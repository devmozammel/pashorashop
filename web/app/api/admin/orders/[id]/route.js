import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { apiError } from "@/lib/error-handler";
import { requireAdmin, unauthorizedResponse } from "@/lib/require-admin";
import { createAuditLog } from "@/lib/audit";
import { sendOrderStatusEmail } from "@/lib/email";
import { getCustomerScore } from "@/lib/customer-scoring";
import { checkSteadfastFraud, getCachedSteadfastFraud } from "@/lib/steadfast";


export const dynamic = "force-dynamic";

export async function GET(req, props) {
    const params = await props.params;

    try {
        const admin = await requireAdmin();
        if (!admin) return unauthorizedResponse();

        const { id } = await params;

        const order = await prisma.order.findUnique({
            where: { id },
            include: {
                items: {
                    include: {
                        product: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                images: true
                            }
                        }
                    }
                },
                history: {
                    orderBy: { createdAt: "desc" }
                },
                user: {
                    select: {
                        email: true
                    }
                }
            }
        });

        if (!order) {
            return NextResponse.json({ ok: false, message: "Order not found" }, { status: 404 });
        }

        // 1. Get internal customer trust score
        const customerScore = await getCustomerScore(order.phone).catch(() => null);

        // 2. Get Steadfast Fraud score using 2-tier cache (DB order snapshot -> Memory Cache -> Live API)
        let steadfastFraud = null;
        if (order.shippingAddress && typeof order.shippingAddress === "object" && order.shippingAddress.steadfastFraud) {
            steadfastFraud = order.shippingAddress.steadfastFraud;
        } else {
            steadfastFraud = getCachedSteadfastFraud(order.phone);
        }

        if (!steadfastFraud) {
            steadfastFraud = await checkSteadfastFraud(order.phone, { force: false }).catch(() => null);
            if (steadfastFraud?.ok) {
                const currentAddr = order.shippingAddress && typeof order.shippingAddress === "object" ? order.shippingAddress : {};
                prisma.order.update({
                    where: { id: order.id },
                    data: {
                        shippingAddress: {
                            ...currentAddr,
                            steadfastFraud
                        }
                    }
                }).catch(err => console.error("Error caching steadfast fraud score in order:", err.message));
            }
        }

        return NextResponse.json({ ok: true, data: { ...order, customerScore, steadfastFraud } });
    } catch (error) {
        return apiError(error, "Get Order Details");
    }
}

export async function PATCH(req, props) {
    const params = await props.params;

    try {
        const admin = await requireAdmin();
        if (!admin) return unauthorizedResponse();

        const { id } = await params;
        const body = await req.json();
        const { status, note, courierName, trackingNumber, adminNote } = body;

        // Start transaction: update order + add history + notify user + affiliate
        const order = await prisma.$transaction(async (tx) => {
            const updatedOrder = await tx.order.update({
                where: { id },
                data: { 
                    status,
                    ...(courierName !== undefined && { courierName }),
                    ...(trackingNumber !== undefined && { trackingNumber }),
                    ...(adminNote !== undefined && { adminNote }),
                }
            });

            if (note || status) {
                await tx.orderStatusHistory.create({
                    data: {
                        orderId: id,
                        status: status || updatedOrder.status,
                        note: note || `Status updated to ${status}`
                    }
                });
            }

            // Automatically notify the user if they are logged in/registered
            if (updatedOrder.userId && status) {
                await tx.notification.create({
                    data: {
                        userId: updatedOrder.userId,
                        type: "ORDER_STATUS_UPDATE",
                        message: `Your order #${updatedOrder.orderNumber} status has been updated to ${status}.`
                    }
                });
            }

            // --- Affiliate Commission Auto-Settlement ---
            if (status === "DELIVERED") {
                // Mark commission as APPROVED when order is delivered.
                // pendingEarnings stays — it was already credited at checkout and is now withdrawable.
                // We only confirm the transaction status to "APPROVED".
                const affiliateTx = await tx.affiliateTransaction.findUnique({
                    where: { orderId: id },
                });
                if (affiliateTx && affiliateTx.status === "PENDING") {
                    await tx.affiliateTransaction.update({
                        where: { id: affiliateTx.id },
                        data: { status: "APPROVED" },
                    });
                    // totalEarnings reflects confirmed (delivered) earnings
                    await tx.affiliateProfile.update({
                        where: { id: affiliateTx.affiliateId },
                        data: {
                            totalEarnings: { increment: affiliateTx.commissionAmount },
                        },
                    });
                }
            }

            if (status === "CANCELLED") {
                // Reject commission and refund pendingEarnings when order is cancelled
                const affiliateTx = await tx.affiliateTransaction.findUnique({
                    where: { orderId: id },
                });
                if (affiliateTx && affiliateTx.status === "PENDING") {
                    await tx.affiliateTransaction.update({
                        where: { id: affiliateTx.id },
                        data: { status: "REJECTED" },
                    });
                    // Reverse the pending earnings that were credited at checkout
                    await tx.affiliateProfile.update({
                        where: { id: affiliateTx.affiliateId },
                        data: {
                            pendingEarnings: { decrement: affiliateTx.commissionAmount },
                        },
                    });
                }
            }
            // -------------------------------------------

            return updatedOrder;
        });

        // Log the action
        const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
        await createAuditLog({
            adminId: admin.user?.id || admin.user?.email || admin.id,
            action: "UPDATE_STATUS",
            entityType: "Order",
            entityId: id,
            meta: { newStatus: status, note, orderNumber: order.orderNumber },
            ip
        });

        // Send status update email (non-blocking)
        if (status && order.userId) {
            const user = await prisma.user.findUnique({ where: { id: order.userId }, select: { email: true } });
            if (user?.email) {
                sendOrderStatusEmail({ order, email: user.email, newStatus: status }).catch(() => { });
            }
        }

        return NextResponse.json({ ok: true, data: order });
    } catch (error) {
        return apiError(error, "Update Order Status");
    }
}

export async function DELETE(req, props) {
    const params = await props.params;

    try {
        const admin = await requireAdmin();
        if (!admin) return unauthorizedResponse();

        const { id } = await params;

        const order = await prisma.order.findUnique({
            where: { id },
            include: {
                affiliateTransaction: true
            }
        });

        if (!order) {
            return NextResponse.json({ ok: false, message: "Order not found" }, { status: 404 });
        }

        await prisma.$transaction(async (tx) => {
            // 1. Revert & delete affiliate transaction if attached
            if (order.affiliateTransaction) {
                if (order.affiliateTransaction.status === "PENDING") {
                    await tx.affiliateProfile.update({
                        where: { id: order.affiliateTransaction.affiliateId },
                        data: {
                            pendingEarnings: { decrement: order.affiliateTransaction.commissionAmount }
                        }
                    }).catch(() => {});
                } else if (order.affiliateTransaction.status === "APPROVED") {
                    await tx.affiliateProfile.update({
                        where: { id: order.affiliateTransaction.affiliateId },
                        data: {
                            totalEarnings: { decrement: order.affiliateTransaction.commissionAmount }
                        }
                    }).catch(() => {});
                }
                await tx.affiliateTransaction.delete({
                    where: { id: order.affiliateTransaction.id }
                });
            }

            // 2. Delete OrderStatusHistory and OrderItem records
            await tx.orderStatusHistory.deleteMany({
                where: { orderId: id }
            });

            await tx.orderItem.deleteMany({
                where: { orderId: id }
            });

            // 3. Delete the order
            await tx.order.delete({
                where: { id }
            });
        });

        // Audit Log
        const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
        await createAuditLog({
            adminId: admin.user?.id || admin.user?.email || admin.id,
            action: "DELETE_ORDER",
            entityType: "Order",
            entityId: id,
            meta: { orderNumber: order.orderNumber, customerName: order.customerName, total: order.total },
            ip
        }).catch(() => {});

        return NextResponse.json({
            ok: true,
            message: `Order #${order.orderNumber} successfully deleted`
        });
    } catch (error) {
        return apiError(error, "Delete Order");
    }
}


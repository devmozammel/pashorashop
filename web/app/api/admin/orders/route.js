import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { apiError } from "@/lib/error-handler";
import { requireAdmin, unauthorizedResponse } from "@/lib/require-admin";
import { createAuditLog } from "@/lib/audit";
import { batchGetCustomerScores } from "@/lib/customer-scoring";
import { formatBangladeshiPhone, getCachedSteadfastFraud } from "@/lib/steadfast";
import { REVIEW_HISTORY_NOTE_PREFIX } from "@/lib/review-message";


export const dynamic = "force-dynamic";

export async function GET(req) {
    try {
        const admin = await requireAdmin();
        if (!admin) return unauthorizedResponse();

        const { searchParams } = new URL(req.url);
        const status = searchParams.get("status");
        const search = searchParams.get("search");
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "20");
        const skip = (page - 1) * limit;

        const where = {};
        if (status === "ABNORMAL") {
            where.isAbnormal = true;
        } else {
            where.isAbnormal = false;
            if (status && status !== "ALL") {
                where.status = status;
            }
        }

        if (search) {
            where.OR = [
                { orderNumber: { contains: search } }, // Case insensitive usually depends on DB collation
                { customerName: { contains: search } },
                { phone: { contains: search } },
            ];
        }

        const [orders, total] = await Promise.all([
            prisma.order.findMany({
                where,
                orderBy: { createdAt: "desc" },
                take: limit,
                skip,
                select: {
                    id: true,
                    orderNumber: true,
                    customerName: true,
                    phone: true,
                    total: true,
                    status: true,
                    createdAt: true,
                    paymentStatus: true,
                    paymentMethod: true,
                    courierName: true,
                    trackingNumber: true,
                    city: true,
                    address: true,
                    deliveryArea: true,
                    shippingAddress: true,
                    isAbnormal: true,
                    items: {
                        select: {
                            name: true,
                            product: {
                                select: {
                                    slug: true,
                                    name: true,
                                },
                            },
                        },
                    },
                    history: {
                        where: {
                            note: { startsWith: REVIEW_HISTORY_NOTE_PREFIX },
                        },
                        orderBy: { createdAt: "desc" },
                        take: 1,
                        select: { createdAt: true },
                    },
                    _count: {
                        select: { items: true }
                    }
                }
            }),
            prisma.order.count({ where })
        ]);

        // Compute customer trust & fraud scores for this batch of orders
        const phoneList = orders.map(o => o.phone).filter(Boolean);
        const scoresMap = await batchGetCustomerScores(phoneList);

        const enrichedOrders = orders.map(order => {
            const clean = formatBangladeshiPhone(order.phone);
            const { shippingAddress, history, ...restOrder } = order;
            const dbFraud = shippingAddress && typeof shippingAddress === "object" ? shippingAddress.steadfastFraud : null;
            const cachedFraud = dbFraud || getCachedSteadfastFraud(order.phone) || null;
            return {
                ...restOrder,
                reviewRequestedAt: history?.[0]?.createdAt || null,
                customerScore: scoresMap[clean] || null,
                steadfastFraud: cachedFraud
            };
        });

        return NextResponse.json({
            ok: true,
            data: enrichedOrders,
            pagination: {
                total,
                pages: Math.ceil(total / limit),
                page,
                limit
            }
        });
    } catch (error) {
        return apiError(error, "Get Orders");
    }
}

export async function POST(req) {
    try {
        const admin = await requireAdmin();
        if (!admin) return unauthorizedResponse();

        const body = await req.json();
        const { 
            customerName, phone, address, city, deliveryArea, 
            deliveryFee = 0, discount = 0, advancePayment = 0,
            paymentMethod = "COD", paymentStatus = "PENDING",
            adminNote = "", items = [], source = "WA"
        } = body;

        if (!customerName || !phone || !address || items.length === 0) {
            return NextResponse.json({ ok: false, message: "Missing required order details" }, { status: 400 });
        }

        // Calculate Subtotal & Total
        const subtotal = items.reduce((sum, item) => sum + (Number(item.unitPrice) * Number(item.quantity)), 0);
        const total = subtotal + Number(deliveryFee) - Number(discount);

        // Generate custom order number based on source channel (e.g. WA-1700000000000)
        const orderNumber = `${source.toUpperCase()}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

        // Process inside transaction to update stock and save order
        const createdOrder = await prisma.$transaction(async (tx) => {
            const orderItemsData = [];
            const stockUpdates = [];

            for (const item of items) {
                if (item.variantId) {
                    const variant = await tx.productVariant.findUnique({
                        where: { id: item.variantId },
                        include: { product: true }
                    });
                    if (!variant) throw new Error(`Product variant not found`);
                    
                    orderItemsData.push({
                        productId: item.productId,
                        variantId: item.variantId,
                        name: `${variant.product.name} (${variant.size || ""} ${variant.color || ""})`.trim(),
                        quantity: Number(item.quantity),
                        unitPrice: Number(item.unitPrice),
                        total: Number(item.unitPrice) * Number(item.quantity)
                    });

                    stockUpdates.push({ type: 'variant', id: item.variantId, quantity: Number(item.quantity) });
                } else {
                    const product = await tx.product.findUnique({
                        where: { id: item.productId }
                    });
                    if (!product) throw new Error(`Product not found`);

                    orderItemsData.push({
                        productId: item.productId,
                        name: product.name,
                        quantity: Number(item.quantity),
                        unitPrice: Number(item.unitPrice),
                        total: Number(item.unitPrice) * Number(item.quantity)
                    });

                    stockUpdates.push({ type: 'product', id: item.productId, quantity: Number(item.quantity) });
                }
            }

            // Create Order
            const order = await tx.order.create({
                data: {
                    orderNumber,
                    customerName,
                    phone,
                    address,
                    city,
                    deliveryArea,
                    deliveryFee: Number(deliveryFee),
                    discount: Number(discount),
                    subtotal,
                    total,
                    paymentMethod,
                    paymentStatus,
                    advancePayment: Number(advancePayment),
                    adminNote,
                    status: "PENDING",
                    items: {
                        create: orderItemsData
                    },
                    history: {
                        create: {
                            status: "PENDING",
                            note: `Manual order created via ${source === 'WA' ? 'WhatsApp' : source === 'FB' ? 'Facebook' : source === 'PH' ? 'Phone' : 'Admin Entry'}`
                        }
                    }
                }
            });

            // Decrement Stock
            for (const update of stockUpdates) {
                if (update.type === 'variant') {
                    await tx.productVariant.update({
                        where: { id: update.id },
                        data: { stock: { decrement: update.quantity } }
                    });
                } else {
                    await tx.product.update({
                        where: { id: update.id },
                        data: { stock: { decrement: update.quantity } }
                    });
                }
            }

            return order;
        });

        // Audit Log
        const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
        await createAuditLog({
            adminId: admin.user?.id || admin.user?.email || admin.id,
            action: "CREATE_MANUAL_ORDER",
            entityType: "Order",
            entityId: createdOrder.id,
            meta: { orderNumber: createdOrder.orderNumber, customerName, total },
            ip
        }).catch(err => console.error("Error creating audit log:", err));

        return NextResponse.json({ ok: true, data: createdOrder });
    } catch (error) {
        return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    }
}

export async function DELETE(req) {
    try {
        const admin = await requireAdmin();
        if (!admin) return unauthorizedResponse();

        const body = await req.json();
        const { orderIds } = body;

        if (!Array.isArray(orderIds) || orderIds.length === 0) {
            return NextResponse.json({ ok: false, message: "No orders selected for deletion" }, { status: 400 });
        }

        const orders = await prisma.order.findMany({
            where: { id: { in: orderIds } },
            include: {
                affiliateTransaction: true
            }
        });

        if (orders.length === 0) {
            return NextResponse.json({ ok: false, message: "No matching orders found" }, { status: 404 });
        }

        await prisma.$transaction(async (tx) => {
            for (const order of orders) {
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
            }

            await tx.orderStatusHistory.deleteMany({
                where: { orderId: { in: orderIds } }
            });

            await tx.orderItem.deleteMany({
                where: { orderId: { in: orderIds } }
            });

            await tx.order.deleteMany({
                where: { id: { in: orderIds } }
            });
        });

        const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
        await createAuditLog({
            adminId: admin.user?.id || admin.user?.email || admin.id,
            action: "BULK_DELETE_ORDERS",
            entityType: "Order",
            entityId: orderIds.join(","),
            meta: { count: orders.length, orderNumbers: orders.map(o => o.orderNumber) },
            ip
        }).catch(() => {});

        return NextResponse.json({
            ok: true,
            message: `${orders.length}টি অর্ডার সফলভাবে ডিলিট করা হয়েছে!`
        });
    } catch (error) {
        return apiError(error, "Bulk Delete Orders");
    }
}



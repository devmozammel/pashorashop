import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff, resolveStaffDbUserId, unauthorizedResponse } from "@/lib/require-admin";
import { createAuditLog } from "@/lib/audit";
import { bookOrderWithCourier } from "@/lib/couriers";
import { formatBangladeshiPhone } from "@/lib/steadfast";

export const dynamic = "force-dynamic";

const confirmAbandonedSchema = z.object({
    customerName: z.string().trim().min(1, "কাস্টমারের নাম দিন").max(120),
    phone: z.string().trim().min(10, "সঠিক ফোন নম্বর দিন").max(25),
    address: z.string().trim().min(3, "সম্পূর্ণ ঠিকানা দিন").max(500),
    city: z.string().max(100).optional().default(""),
    deliveryArea: z.enum(["INSIDE_DHAKA", "OUTSIDE_DHAKA"]).optional().default("INSIDE_DHAKA"),
    deliveryFee: z.coerce.number().min(0).max(5000).optional().default(70),
    discount: z.coerce.number().min(0).max(100000).optional().default(0),
    advancePayment: z.coerce.number().min(0).max(1000000).optional().default(0),
    paymentMethod: z.enum(["COD", "ONLINE"]).optional().default("COD"),
    adminNote: z.string().max(1000).optional().default(""),
    autoBookCourier: z.boolean().optional().default(false),
    items: z
        .array(
            z.object({
                productId: z.string().min(1),
                variantId: z.string().nullable().optional(),
                name: z.string().optional(),
                quantity: z.coerce.number().int().min(1).max(100),
                unitPrice: z.coerce.number().min(0).max(1000000),
            })
        )
        .min(1, "অন্তত ১টি প্রোডাক্ট থাকতে হবে"),
});

export async function POST(req, props) {
    const params = await props.params;
    try {
        const staff = await requireStaff();
        if (!staff) return unauthorizedResponse();

        const { id } = await params;
        const rawBody = await req.json();
        const parsed = confirmAbandonedSchema.safeParse(rawBody);
        if (!parsed.success) {
            return NextResponse.json(
                { ok: false, message: parsed.error.issues[0]?.message || "অর্ডারের তথ্য সঠিক নয়" },
                { status: 400 }
            );
        }

        const {
            customerName,
            phone,
            address,
            city,
            deliveryArea,
            deliveryFee,
            discount,
            advancePayment,
            paymentMethod,
            adminNote,
            autoBookCourier,
            items,
        } = parsed.data;

        const abandoned = await prisma.abandonedCheckout.findUnique({ where: { id } });
        if (!abandoned) {
            return NextResponse.json(
                { ok: false, message: "এই অ্যাবানডনড চেকআউটটি পাওয়া যায়নি বা ইতিমধ্যে কনফার্ম করা হয়েছে" },
                { status: 404 }
            );
        }

        const cleanPhone = formatBangladeshiPhone(phone) || phone;
        const subtotal = items.reduce((sum, item) => sum + Number(item.unitPrice) * Number(item.quantity), 0);
        const total = Math.max(0, subtotal + Number(deliveryFee || 0) - Number(discount || 0));
        const paymentStatus =
            Number(advancePayment || 0) >= total && total > 0
                ? "PAID"
                : Number(advancePayment || 0) > 0
                  ? "PARTIAL_PAID"
                  : "PENDING";

        const orderNumber = `REC-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 89)}`;
        const dbUserId = await resolveStaffDbUserId(staff);
        const staffLabel = staff.user?.name || staff.user?.email || "Admin";

        const createdOrder = await prisma.$transaction(async (tx) => {
            const orderItemsData = [];
            const stockUpdates = [];

            for (const item of items) {
                if (item.variantId) {
                    const variant = await tx.productVariant.findUnique({
                        where: { id: item.variantId },
                        include: { product: true },
                    });
                    if (variant) {
                        orderItemsData.push({
                            productId: variant.productId,
                            variantId: variant.id,
                            name: `${variant.product.name} (${variant.size || ""} ${variant.color || ""})`.trim(),
                            quantity: Number(item.quantity),
                            unitPrice: Number(item.unitPrice),
                            total: Number(item.unitPrice) * Number(item.quantity),
                        });
                        stockUpdates.push({ type: "variant", id: variant.id, quantity: Number(item.quantity) });
                        continue;
                    }
                }

                const product = await tx.product.findUnique({
                    where: { id: item.productId },
                });
                if (!product) {
                    throw new Error(`প্রোডাক্টটি পাওয়া যায়নি (${item.name || item.productId})`);
                }

                orderItemsData.push({
                    productId: product.id,
                    name: product.name,
                    quantity: Number(item.quantity),
                    unitPrice: Number(item.unitPrice),
                    total: Number(item.unitPrice) * Number(item.quantity),
                });
                stockUpdates.push({ type: "product", id: product.id, quantity: Number(item.quantity) });
            }

            const order = await tx.order.create({
                data: {
                    orderNumber,
                    customerName,
                    phone: cleanPhone,
                    address,
                    city: city || (deliveryArea === "INSIDE_DHAKA" ? "Dhaka" : "Outside Dhaka"),
                    deliveryArea,
                    deliveryFee: Number(deliveryFee || 0),
                    discount: Number(discount || 0),
                    subtotal,
                    total,
                    paymentMethod,
                    paymentStatus,
                    advancePayment: Number(advancePayment || 0),
                    adminNote: adminNote || "Recovered from Abandoned Carts",
                    status: "CONFIRMED",
                    isAbnormal: false,
                    createdById: dbUserId,
                    items: { create: orderItemsData },
                    history: {
                        create: {
                            status: "CONFIRMED",
                            note: `Order confirmed from Abandoned Carts by ${staffLabel}`,
                        },
                    },
                },
                include: { items: true },
            });

            for (const update of stockUpdates) {
                if (update.type === "variant") {
                    await tx.productVariant.update({
                        where: { id: update.id },
                        data: { stock: { decrement: update.quantity } },
                    });
                } else {
                    await tx.product.update({
                        where: { id: update.id },
                        data: { stock: { decrement: update.quantity } },
                    });
                }
            }

            await tx.abandonedCheckout.delete({ where: { id } });

            return order;
        });

        let courierBooking = null;
        let finalOrder = createdOrder;

        if (autoBookCourier) {
            try {
                courierBooking = await bookOrderWithCourier(createdOrder, "Steadfast");
                if (courierBooking.ok) {
                    finalOrder = await prisma.$transaction(async (tx) => {
                        const updated = await tx.order.update({
                            where: { id: createdOrder.id },
                            data: {
                                courierName: courierBooking.courierName || "Steadfast",
                                trackingNumber: courierBooking.trackingCode,
                                status: "SHIPPED",
                            },
                            include: { items: true },
                        });
                        await tx.orderStatusHistory.create({
                            data: {
                                orderId: createdOrder.id,
                                status: "SHIPPED",
                                note: `Auto-booked with ${courierBooking.courierName || "Steadfast"}. Tracking: ${courierBooking.trackingCode}`,
                            },
                        });
                        return updated;
                    });
                }
            } catch (courierErr) {
                courierBooking = { ok: false, message: courierErr.message };
            }
        }

        const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
        await createAuditLog({
            adminId: staff.user?.id || staff.user?.email || "staff",
            action: "CONFIRM_ABANDONED_CHECKOUT",
            entityType: "Order",
            entityId: finalOrder.id,
            meta: {
                abandonedCheckoutId: id,
                orderNumber: finalOrder.orderNumber,
                customerName,
                total,
                courierBooked: Boolean(courierBooking?.ok),
            },
            ip,
        }).catch(() => {});

        return NextResponse.json({
            ok: true,
            data: finalOrder,
            courierBooking,
        });
    } catch (error) {
        console.error("Confirm abandoned checkout error:", error);
        return NextResponse.json(
            { ok: false, message: error.message || "অর্ডার কনফার্ম করতে সমস্যা হয়েছে" },
            { status: 500 }
        );
    }
}

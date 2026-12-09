import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, unauthorizedResponse } from "@/lib/require-admin";
import { buildTrackingMessage, getTrackingWhatsAppUrl } from "@/lib/tracking-message";

export const dynamic = "force-dynamic";

export async function POST(req, props) {
    const params = await props.params;

    try {
        const admin = await requireAdmin();
        if (!admin) return unauthorizedResponse();

        const { id } = await params;

        const order = await prisma.order.findUnique({
            where: { id },
            select: {
                id: true,
                orderNumber: true,
                customerName: true,
                phone: true,
                total: true,
                status: true,
                trackingNumber: true,
                courierName: true,
                userId: true
            }
        });

        if (!order) {
            return NextResponse.json({ ok: false, message: "Order not found" }, { status: 404 });
        }

        const trackingCode = order.trackingNumber || "";
        const trackingUrl = trackingCode ? `https://steadfast.com.bd/t/${trackingCode}` : "";
        const trackingMsg = buildTrackingMessage(order);
        const whatsappUrl = getTrackingWhatsAppUrl(order);

        // Record event in timeline history
        await prisma.orderStatusHistory.create({
            data: {
                orderId: id,
                status: order.status || "SHIPPED",
                note: `কাস্টমারকে Steadfast ট্র্যাকিং লিংক পাঠানো হয়েছে${trackingCode ? ` (Tracking: ${trackingCode})` : ""}`
            }
        });

        // In-app notification for registered user
        if (order.userId && trackingCode) {
            try {
                await prisma.notification.create({
                    data: {
                        userId: order.userId,
                        type: "ORDER_STATUS_UPDATE",
                        message: `আপনার অর্ডার #${order.orderNumber} কুরিয়ারে পাঠানো হয়েছে। ট্র্যাকিং লিংক: ${trackingUrl}`
                    }
                });
            } catch (_) {}
        }

        return NextResponse.json({
            ok: true,
            message: "ট্র্যাকিং লিংক কাস্টমারকে পাঠানোর রেকর্ড যুক্ত হয়েছে",
            trackingCode,
            trackingUrl,
            messageText: trackingMsg,
            whatsappUrl
        });

    } catch (error) {
        return NextResponse.json({ ok: false, message: error.message || "Failed to notify tracking" }, { status: 500 });
    }
}

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin, unauthorizedResponse } from "@/lib/require-admin";
import { formatCleanPhone } from "@/lib/tracking-message";
import {
    buildReviewRequestMessage,
    getReviewRequestWhatsAppUrl,
    REVIEW_HISTORY_NOTE_PREFIX,
} from "@/lib/review-message";
import { sendChannelReply } from "@/lib/meta-api";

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
                status: true,
                userId: true,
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
            },
        });

        if (!order) {
            return NextResponse.json({ ok: false, message: "অর্ডার পাওয়া যায়নি" }, { status: 404 });
        }

        if (order.status !== "DELIVERED") {
            return NextResponse.json(
                { ok: false, message: "শুধুমাত্র ডেলিভার্ড (DELIVERED) অর্ডারের জন্য রিভিউ মেসেজ পাঠানো যাবে" },
                { status: 400 }
            );
        }

        const cleanPhone = formatCleanPhone(order.phone);
        if (!cleanPhone) {
            return NextResponse.json(
                { ok: false, message: "কাস্টমারের সঠিক ফোন নম্বর পাওয়া যায়নি" },
                { status: 400 }
            );
        }

        const reviewMsg = buildReviewRequestMessage(order);
        const whatsappUrl = getReviewRequestWhatsAppUrl(order);

        let sentViaApi = false;
        let apiError = null;
        try {
            const waResult = await sendChannelReply({
                channel: "WHATSAPP",
                externalUserId: cleanPhone,
                externalThreadId: cleanPhone,
                text: reviewMsg,
            });
            if (waResult?.ok && !waResult?.simulated) {
                sentViaApi = true;
            } else if (waResult && !waResult.ok) {
                apiError = waResult.message || null;
            }
        } catch (err) {
            apiError = err?.message || null;
        }

        // Record event in timeline history
        await prisma.orderStatusHistory.create({
            data: {
                orderId: id,
                status: order.status,
                note: sentViaApi
                    ? `${REVIEW_HISTORY_NOTE_PREFIX} (WhatsApp Cloud API)`
                    : `${REVIEW_HISTORY_NOTE_PREFIX} (WhatsApp ওয়েব লিংক)`,
            },
        });

        // In-app notification for registered user
        if (order.userId) {
            try {
                await prisma.notification.create({
                    data: {
                        userId: order.userId,
                        type: "ORDER_REVIEW_REQUEST",
                        message: `আপনার অর্ডার #${order.orderNumber} ডেলিভারি হয়েছে। আমাদের প্রোডাক্টটি কেমন লেগেছে তা জানিয়ে একটি রিভিউ দিন!`,
                    },
                });
            } catch (_) {}
        }

        return NextResponse.json({
            ok: true,
            sentViaApi,
            apiError,
            message: sentViaApi
                ? "WhatsApp Cloud API দিয়ে কাস্টমারকে অটোমেটিক রিভিউ মেসেজ পাঠানো হয়েছে!"
                : "রিভিউ মেসেজ প্রস্তুত! WhatsApp-এ পাঠাতে ওপেন হচ্ছে...",
            messageText: reviewMsg,
            whatsappUrl,
        });
    } catch (error) {
        return NextResponse.json(
            { ok: false, message: error.message || "রিভিউ মেসেজ পাঠাতে সমস্যা হয়েছে" },
            { status: 500 }
        );
    }
}

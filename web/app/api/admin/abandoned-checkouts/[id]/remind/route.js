import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaff, unauthorizedResponse } from "@/lib/require-admin";
import { sendChannelReply } from "@/lib/meta-api";
import { formatBangladeshiPhone } from "@/lib/steadfast";

export const dynamic = "force-dynamic";

function buildRecoveryMessage(name, total) {
    return `আসসালামু আলাইকুম ${name || "স্যার/ম্যাম"}! আপনি Pashora Shop (pashorashop.com) থেকে আপনার পছন্দের পণ্যটি (মোট ৳${total || 0}) অর্ডার করার চেষ্টা করছিলেন, কিন্তু হয়তো কোনো কারণে সম্পন্ন করতে পারেননি।\n\nআপনি কি পণ্যটি নিতে আগ্রহী? আমাদের জানালে এখনই অর্ডারটি কনফার্ম করে দিচ্ছি। ধন্যবাদ!`;
}

export async function POST(req, props) {
    const params = await props.params;
    try {
        const staff = await requireStaff();
        if (!staff) return unauthorizedResponse();

        const { id } = await params;
        const row = await prisma.abandonedCheckout.findUnique({ where: { id } });
        if (!row) {
            return NextResponse.json(
                { ok: false, message: "Abandoned checkout not found" },
                { status: 404 }
            );
        }

        const cleanPhone = formatBangladeshiPhone(row.phone);
        if (!cleanPhone || cleanPhone.length !== 11) {
            return NextResponse.json(
                { ok: false, message: "সঠিক ১১ সংখ্যার মোবাইল নম্বর নেই" },
                { status: 400 }
            );
        }

        const waRecipient = `88${cleanPhone}`;
        const message = buildRecoveryMessage(row.name, row.total);
        const fallbackUrl = `https://wa.me/${waRecipient}?text=${encodeURIComponent(message)}`;

        const sendRes = await sendChannelReply({
            channel: "WHATSAPP",
            externalUserId: waRecipient,
            externalThreadId: waRecipient,
            message,
        });

        if (!sendRes?.ok) {
            return NextResponse.json(
                {
                    ok: false,
                    message: sendRes?.message || "WhatsApp Cloud API কনফিগার করা নেই; ওয়েব লিংক ব্যবহার করুন।",
                    fallbackUrl,
                },
                { status: 200 }
            );
        }

        await prisma.abandonedCheckout.update({
            where: { id },
            data: { recoveryNotifiedAt: new Date() },
        });

        return NextResponse.json({
            ok: true,
            message: "WhatsApp রিমাইন্ডার পাঠানো হয়েছে",
        });
    } catch (error) {
        console.error("Abandoned checkout WhatsApp remind error:", error);
        return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    }
}

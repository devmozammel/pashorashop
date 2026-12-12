import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaff, unauthorizedResponse } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

export async function POST(req) {
    try {
        const staff = await requireStaff();
        if (!staff) return unauthorizedResponse();

        const body = await req.json();
        const orderIds = Array.isArray(body?.orderIds) ? body.orderIds.filter(Boolean) : [];
        if (orderIds.length === 0) {
            return NextResponse.json(
                { ok: false, message: "অন্তত ১টি অর্ডার সিলেক্ট করুন" },
                { status: 400 }
            );
        }

        const [orders, settingRow] = await Promise.all([
            prisma.order.findMany({
                where: { id: { in: orderIds } },
                include: { items: true },
                orderBy: { createdAt: "desc" },
            }),
            prisma.siteSetting.findUnique({
                where: { key: "store_settings" },
            }),
        ]);

        let store = {
            siteName: "Pashora Shop",
            address: "Dhaka, Bangladesh",
            supportPhone: "",
            supportEmail: "",
        };
        if (settingRow?.value) {
            try {
                const parsed = JSON.parse(settingRow.value);
                store = {
                    siteName: parsed.siteName || store.siteName,
                    address: parsed.address || store.address,
                    supportPhone: parsed.supportPhone || parsed.phone || "",
                    supportEmail: parsed.supportEmail || "",
                };
            } catch {
                // fallback
            }
        }

        return NextResponse.json({
            ok: true,
            data: orders,
            store,
        });
    } catch (error) {
        console.error("Bulk print error:", error);
        return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    }
}

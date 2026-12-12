import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaff, unauthorizedResponse } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const staff = await requireStaff();
        if (!staff) return unauthorizedResponse();

        const [checkouts, settingRow] = await Promise.all([
            prisma.abandonedCheckout.findMany({
                orderBy: {
                    updatedAt: "desc",
                },
            }),
            prisma.siteSetting.findUnique({
                where: { key: "store_settings" },
            }),
        ]);

        let deliveryFeeInside = 70;
        let deliveryFeeOutside = 130;
        if (settingRow?.value) {
            try {
                const parsed = JSON.parse(settingRow.value);
                if (parsed.deliveryFeeInside !== undefined) {
                    deliveryFeeInside = Number(parsed.deliveryFeeInside);
                }
                if (parsed.deliveryFeeOutside !== undefined) {
                    deliveryFeeOutside = Number(parsed.deliveryFeeOutside);
                }
            } catch {
                // fallback to defaults
            }
        }

        return NextResponse.json({
            ok: true,
            data: checkouts,
            settings: {
                deliveryFeeInside,
                deliveryFeeOutside,
            },
        });
    } catch (error) {
        console.error("Fetch abandoned checkouts error:", error);
        return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    }
}

export async function DELETE(req) {
    try {
        const staff = await requireStaff();
        if (!staff) return unauthorizedResponse();

        const url = new URL(req.url);
        const id = url.searchParams.get("id");
        const olderThanDays = url.searchParams.get("olderThanDays");

        if (id) {
            await prisma.abandonedCheckout.delete({
                where: { id },
            });
            return NextResponse.json({
                ok: true,
                deletedCount: 1,
                message: "Draft checkout deleted successfully",
            });
        }

        if (olderThanDays) {
            const days = Math.max(1, parseInt(olderThanDays, 10) || 7);
            const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
            const result = await prisma.abandonedCheckout.deleteMany({
                where: {
                    updatedAt: { lt: cutoff },
                },
            });
            return NextResponse.json({
                ok: true,
                deletedCount: result.count,
                message: `${days} দিনের পুরনো ${result.count}টি ড্রাফট ডিলিট করা হয়েছে`,
            });
        }

        const body = await req.json().catch(() => ({}));
        const ids = Array.isArray(body?.ids) ? body.ids.filter(Boolean) : [];
        if (ids.length === 0) {
            return NextResponse.json(
                { ok: false, message: "ID or ids array is required" },
                { status: 400 }
            );
        }

        const result = await prisma.abandonedCheckout.deleteMany({
            where: { id: { in: ids } },
        });

        return NextResponse.json({
            ok: true,
            deletedCount: result.count,
            message: `${result.count}টি ড্রাফট সফলভাবে ডিলিট করা হয়েছে`,
        });
    } catch (error) {
        console.error("Delete abandoned checkout error:", error);
        return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    }
}

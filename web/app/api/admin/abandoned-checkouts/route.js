import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaff, unauthorizedResponse } from "@/lib/require-admin";
import { batchGetCustomerScores } from "@/lib/customer-scoring";
import { formatBangladeshiPhone, getCachedSteadfastFraud } from "@/lib/steadfast";

export const dynamic = "force-dynamic";

const ALLOWED_CALL_STATUSES = ["NEW", "CALLED", "NO_ANSWER", "FOLLOW_UP", "FAKE"];

export async function GET() {
    try {
        const staff = await requireStaff();
        if (!staff) return unauthorizedResponse();

        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

        const [checkouts, settingRow, recentOrders] = await Promise.all([
            prisma.abandonedCheckout.findMany({
                orderBy: {
                    updatedAt: "desc",
                },
            }),
            prisma.siteSetting.findUnique({
                where: { key: "store_settings" },
            }),
            prisma.order.findMany({
                where: {
                    createdAt: { gte: sevenDaysAgo },
                    status: { not: "CANCELLED" },
                },
                select: {
                    phone: true,
                    orderNumber: true,
                    createdAt: true,
                },
                orderBy: { createdAt: "desc" },
            }),
        ]);

        const phoneList = checkouts.map((c) => c.phone).filter(Boolean);
        const cleanPhones = Array.from(new Set(phoneList.map(formatBangladeshiPhone).filter(Boolean)));
        const phoneVariants = cleanPhones.flatMap((p) => [p, `880${p.replace(/^0/, "")}`, p.replace(/^0/, "")]);

        const [scoresMap, fraudOrders] = await Promise.all([
            batchGetCustomerScores(phoneList).catch(() => ({})),
            phoneVariants.length > 0
                ? prisma.order.findMany({
                      where: { phone: { in: phoneVariants } },
                      select: { phone: true, shippingAddress: true },
                      orderBy: { createdAt: "desc" },
                  }).catch(() => [])
                : Promise.resolve([]),
        ]);

        const dbFraudByPhone = new Map();
        for (const fo of fraudOrders) {
            const p = formatBangladeshiPhone(fo.phone);
            const sf = fo.shippingAddress && typeof fo.shippingAddress === "object" ? fo.shippingAddress.steadfastFraud : null;
            if (p && sf?.ok && !dbFraudByPhone.has(p)) {
                dbFraudByPhone.set(p, sf);
            }
        }

        // Map normalized phone -> most recent non-cancelled order
        const recentOrderByPhone = new Map();
        for (const ord of recentOrders) {
            const clean = formatBangladeshiPhone(ord.phone);
            if (clean && !recentOrderByPhone.has(clean)) {
                recentOrderByPhone.set(clean, ord);
            }
        }

        const enriched = checkouts.map((row) => {
            const clean = formatBangladeshiPhone(row.phone);
            const matchedOrder = clean ? recentOrderByPhone.get(clean) : null;
            const cachedFraud = (clean && (getCachedSteadfastFraud(clean) || dbFraudByPhone.get(clean))) || null;
            return {
                ...row,
                customerScore: (clean && scoresMap[clean]) || null,
                steadfastFraud: cachedFraud,
                alreadyOrdered: Boolean(
                    matchedOrder && new Date(matchedOrder.createdAt) >= new Date(row.createdAt)
                ),
                recentOrderNumber: matchedOrder?.orderNumber || null,
            };
        });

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
            data: enriched,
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

export async function PATCH(req) {
    try {
        const staff = await requireStaff();
        if (!staff) return unauthorizedResponse();

        const body = await req.json();
        const { id, callStatus, callNote } = body || {};

        if (!id) {
            return NextResponse.json({ ok: false, message: "ID is required" }, { status: 400 });
        }

        const updateData = {};
        if (callStatus !== undefined) {
            if (!ALLOWED_CALL_STATUSES.includes(callStatus)) {
                return NextResponse.json({ ok: false, message: "Invalid callStatus" }, { status: 400 });
            }
            updateData.callStatus = callStatus;
        }
        if (callNote !== undefined) {
            updateData.callNote = callNote === null ? null : String(callNote).slice(0, 500);
        }

        const updated = await prisma.abandonedCheckout.update({
            where: { id },
            data: updateData,
        });

        return NextResponse.json({ ok: true, data: updated });
    } catch (error) {
        console.error("Update abandoned checkout status error:", error);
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

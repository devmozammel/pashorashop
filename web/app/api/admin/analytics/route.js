export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { requireAdmin, unauthorizedResponse } from "@/lib/require-admin";

export async function GET(req) {
    try {
        const admin = await requireAdmin();
        if (!admin) return unauthorizedResponse();

        const { searchParams } = new URL(req.url);
        const range = searchParams.get("range") || "30d";
        const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;

        const since = new Date();
        since.setDate(since.getDate() - days);

        const [orders, deliveredOrders, cancelledShipped, adGroups] = await Promise.all([
            prisma.order.findMany({
                where: {
                    createdAt: { gte: since },
                    status: { not: "CANCELLED" },
                },
                select: {
                    createdAt: true,
                    total: true,
                },
            }),
            prisma.order.findMany({
                where: {
                    createdAt: { gte: since },
                    status: "DELIVERED",
                },
                select: {
                    total: true,
                    deliveryFee: true,
                    discount: true,
                    items: {
                        select: {
                            quantity: true,
                            product: { select: { costPrice: true } },
                        },
                    },
                },
            }),
            prisma.order.findMany({
                where: {
                    createdAt: { gte: since },
                    status: "CANCELLED",
                    trackingNumber: { not: null },
                },
                select: { deliveryFee: true },
            }),
            prisma.order.groupBy({
                by: ["adSource"],
                where: {
                    createdAt: { gte: since },
                    status: { not: "CANCELLED" },
                },
                _count: { id: true },
                _sum: { total: true },
            }),
        ]);

        const salesMap = {};
        orders.forEach((order) => {
            const date = order.createdAt.toISOString().split("T")[0];
            salesMap[date] = (salesMap[date] || 0) + Number(order.total);
        });

        const salesByDay = Object.keys(salesMap)
            .map((date) => ({
                date,
                sales: salesMap[date],
            }))
            .sort((a, b) => a.date.localeCompare(b.date));

        const topProductsRaw = await prisma.orderItem.groupBy({
            by: ["productId", "name"],
            _sum: { quantity: true },
            orderBy: { _sum: { quantity: "desc" } },
            take: 5,
        });

        const topProducts = topProductsRaw.map((item) => ({
            name: item.name,
            quantity: item._sum.quantity,
        }));

        let revenue = 0;
        let cogs = 0;
        let deliveryFees = 0;
        for (const ord of deliveredOrders) {
            revenue += Number(ord.total || 0);
            deliveryFees += Number(ord.deliveryFee || 0);
            for (const item of ord.items || []) {
                cogs += Number(item.product?.costPrice || 0) * Number(item.quantity || 1);
            }
        }
        const returnLoss = cancelledShipped.reduce(
            (sum, o) => sum + Number(o.deliveryFee || 0),
            0
        );
        const netProfit = revenue - cogs - deliveryFees - returnLoss;

        return NextResponse.json({
            ok: true,
            rangeDays: days,
            salesByDay,
            topProducts,
            profitSummary: {
                revenue,
                cogs,
                deliveryFees,
                returnLoss,
                netProfit,
                marginPercent: revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0,
            },
            adAttribution: adGroups.map((g) => ({
                source: g.adSource || "DIRECT / WEB",
                orders: g._count.id,
                revenue: Number(g._sum.total || 0),
            })),
        });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ ok: false, error: "Internal Error" }, { status: 500 });
    }
}

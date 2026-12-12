import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, unauthorizedResponse } from "@/lib/require-admin";
import { serializePrisma } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export async function GET(req) {
    try {
        const admin = await requireAdmin();
        if (!admin) return unauthorizedResponse();

        // 1. Total Orders
        const totalOrders = await prisma.order.count();

        // 2. Total Revenue (Only count DELIVERED orders)
        const revenueAgg = await prisma.order.aggregate({
            where: {
                status: 'DELIVERED'
            },
            _sum: {
                total: true
            }
        });
        const totalRevenue = revenueAgg._sum.total || 0;

        // 3. Active Products count
        const activeProducts = await prisma.product.count({
            where: { isActive: true }
        });

        // 4. Total Users Count
        const totalUsers = await prisma.user.count();

        // 5. Low Stock & Out of Stock Products (threshold <= 5)
        const [lowStockProductsRaw, lowStockCount, outOfStockCount] = await Promise.all([
            prisma.product.findMany({
                where: { stock: { lte: 5 }, isActive: true },
                take: 8,
                orderBy: { stock: 'asc' },
                select: { id: true, name: true, slug: true, stock: true, price: true }
            }),
            prisma.product.count({ where: { stock: { gt: 0, lte: 5 }, isActive: true } }),
            prisma.product.count({ where: { stock: { lte: 0 }, isActive: true } }),
        ]);

        // 6. Recent Orders
        const recentOrdersRaw = await prisma.order.findMany({
            take: 6,
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                orderNumber: true,
                customerName: true,
                phone: true,
                total: true,
                status: true,
                createdAt: true
            }
        });

        // 7. Status Breakdown
        const statusCountsRaw = await prisma.order.groupBy({
            by: ['status'],
            _count: { id: true }
        });
        const statusCounts = {
            PENDING: 0,
            CONFIRMED: 0,
            PACKED: 0,
            SHIPPED: 0,
            DELIVERED: 0,
            CANCELLED: 0
        };
        statusCountsRaw.forEach(item => {
            if (statusCounts[item.status] !== undefined) {
                statusCounts[item.status] = item._count.id;
            }
        });

        // 8. Today's metrics
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);

        const todayOrdersCount = await prisma.order.count({
            where: { createdAt: { gte: startOfToday } }
        });

        const todayRevenueAgg = await prisma.order.aggregate({
            where: {
                createdAt: { gte: startOfToday },
                status: { not: 'CANCELLED' }
            },
            _sum: { total: true }
        });
        const todayRevenue = todayRevenueAgg._sum.total || 0;

        // 9. Last 14 days sales trend for inline dashboard chart
        const fourteenDaysAgo = new Date();
        fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
        fourteenDaysAgo.setHours(0, 0, 0, 0);

        const recentSalesOrders = await prisma.order.findMany({
            where: {
                createdAt: { gte: fourteenDaysAgo },
                status: { not: 'CANCELLED' }
            },
            select: {
                createdAt: true,
                total: true
            }
        });

        const salesMap = {};
        for (let i = 13; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            salesMap[dateStr] = { sales: 0, count: 0 };
        }

        recentSalesOrders.forEach(ord => {
            const dateStr = ord.createdAt.toISOString().split('T')[0];
            if (salesMap[dateStr]) {
                salesMap[dateStr].sales += Number(ord.total) || 0;
                salesMap[dateStr].count += 1;
            }
        });

        const salesTrends = Object.keys(salesMap).sort().map(date => {
            const dateObj = new Date(date);
            return {
                date,
                label: dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                dayName: dateObj.toLocaleDateString('en-US', { weekday: 'short' }),
                sales: salesMap[date].sales,
                count: salesMap[date].count
            };
        });

        // 10. 30-Day Net Profit & Ad ROI Summary
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const [delivered30d, cancelledShipped30d, adOrders30d] = await Promise.all([
            prisma.order.findMany({
                where: { status: 'DELIVERED', createdAt: { gte: thirtyDaysAgo } },
                select: {
                    total: true,
                    subtotal: true,
                    deliveryFee: true,
                    discount: true,
                    items: {
                        select: {
                            quantity: true,
                            product: { select: { costPrice: true } }
                        }
                    }
                }
            }),
            prisma.order.findMany({
                where: {
                    status: 'CANCELLED',
                    trackingNumber: { not: null },
                    createdAt: { gte: thirtyDaysAgo }
                },
                select: { deliveryFee: true }
            }),
            prisma.order.groupBy({
                by: ['adSource'],
                where: {
                    createdAt: { gte: thirtyDaysAgo },
                    status: { not: 'CANCELLED' }
                },
                _count: { id: true },
                _sum: { total: true }
            }),
        ]);

        let revenue30d = 0;
        let cogs30d = 0;
        let deliveryFees30d = 0;
        for (const ord of delivered30d) {
            revenue30d += Number(ord.total || 0);
            deliveryFees30d += Number(ord.deliveryFee || 0);
            for (const item of ord.items || []) {
                cogs30d += Number(item.product?.costPrice || 0) * Number(item.quantity || 1);
            }
        }
        const returnLoss30d = cancelledShipped30d.reduce(
            (sum, o) => sum + Number(o.deliveryFee || 0),
            0
        );
        const netProfit30d = revenue30d - cogs30d - deliveryFees30d - returnLoss30d;
        const netMargin30d = revenue30d > 0 ? Math.round((netProfit30d / revenue30d) * 100) : 0;

        const adBreakdown = adOrders30d.map((row) => ({
            source: row.adSource || "DIRECT / WEB",
            orders: row._count.id,
            revenue: Number(row._sum.total || 0),
        })).sort((a, b) => b.revenue - a.revenue);

        const data = {
            stats: {
                revenue: totalRevenue,
                orders: totalOrders,
                products: activeProducts,
                users: totalUsers,
                todayRevenue,
                todayOrders: todayOrdersCount,
                lowStockCount,
                outOfStockCount,
            },
            profitSummary: {
                revenue30d,
                cogs30d,
                deliveryFees30d,
                returnLoss30d,
                netProfit30d,
                netMargin30d,
                deliveredCount30d: delivered30d.length,
                returnedCount30d: cancelledShipped30d.length,
            },
            adBreakdown,
            statusCounts,
            salesTrends,
            lowStockProducts: serializePrisma(lowStockProductsRaw),
            recentOrders: serializePrisma(recentOrdersRaw)
        };

        return NextResponse.json({ ok: true, data });
    } catch (error) {
        return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    }
}

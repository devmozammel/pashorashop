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

        // 5. Low Stock Products
        const lowStockProductsRaw = await prisma.product.findMany({
            where: { stock: { lt: 10 }, isActive: true },
            take: 5,
            orderBy: { stock: 'asc' }
        });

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

        const data = {
            stats: {
                revenue: totalRevenue,
                orders: totalOrders,
                products: activeProducts,
                users: totalUsers,
                todayRevenue,
                todayOrders: todayOrdersCount
            },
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

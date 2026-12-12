"use client";

import { useEffect, useState, useMemo } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { 
    DollarSign, ShoppingBag, Box, Users, ArrowUpRight, 
    Truck, Clock, AlertTriangle, CheckCircle2, ChevronRight, 
    RefreshCw, Plus, MessageSquare, ExternalLink, Calendar,
    PackageCheck, Sparkles, Filter
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

// KPI Card with refined enterprise typography
function StatCard({ title, value, subtext, icon: Icon, badge, accent = "emerald" }) {
    const accents = {
        emerald: {
            bg: "bg-emerald-50",
            icon: "text-emerald-700",
            border: "hover:border-emerald-200",
            ring: "group-hover:ring-emerald-500/10"
        },
        blue: {
            bg: "bg-blue-50",
            icon: "text-blue-700",
            border: "hover:border-blue-200",
            ring: "group-hover:ring-blue-500/10"
        },
        purple: {
            bg: "bg-purple-50",
            icon: "text-purple-700",
            border: "hover:border-purple-200",
            ring: "group-hover:ring-purple-500/10"
        },
        amber: {
            bg: "bg-amber-50",
            icon: "text-amber-700",
            border: "hover:border-amber-200",
            ring: "group-hover:ring-amber-500/10"
        }
    };

    const style = accents[accent] || accents.emerald;

    return (
        <div className={`group bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs transition-all duration-200 ${style.border} hover:shadow-md`}>
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</p>
                    <h3 className="text-2xl font-bold mt-1 text-slate-900 tracking-tight tabular-nums">
                        {value}
                    </h3>
                </div>
                <div className={`w-10 h-10 rounded-xl ${style.bg} flex items-center justify-center ${style.icon} transition group-hover:scale-105`}>
                    <Icon className="w-5 h-5" />
                </div>
            </div>

            {subtext && (
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">{subtext}</span>
                    {badge && (
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                            {badge}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}

// Native Interactive SVG Area Chart
function SalesTrendChart({ data = [] }) {
    const [viewMode, setViewMode] = useState("sales"); // "sales" | "count"
    const [hoveredIdx, setHoveredIdx] = useState(null);

    const values = useMemo(() => {
        if (!data || data.length === 0) return [];
        return data.map(d => viewMode === "sales" ? d.sales : d.count);
    }, [data, viewMode]);

    const maxVal = useMemo(() => {
        const m = Math.max(...values, 10);
        return m === 0 ? 10 : m;
    }, [values]);

    const width = 600;
    const height = 180;
    const padding = 20;

    // Generate SVG path points
    const points = useMemo(() => {
        if (values.length === 0) return [];
        const stepX = (width - padding * 2) / (values.length - 1 || 1);
        return values.map((val, i) => {
            const x = padding + i * stepX;
            const y = height - padding - ((val / maxVal) * (height - padding * 2));
            return { x, y, val, item: data[i] };
        });
    }, [values, maxVal, data]);

    const pathD = useMemo(() => {
        if (points.length < 2) return "";
        return points.reduce((acc, curr, i, arr) => {
            if (i === 0) return `M ${curr.x} ${curr.y}`;
            const prev = arr[i - 1];
            const cx = (prev.x + curr.x) / 2;
            return `${acc} C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
        }, "");
    }, [points]);

    const areaD = useMemo(() => {
        if (!pathD || points.length === 0) return "";
        const first = points[0];
        const last = points[points.length - 1];
        const bottomY = height - padding;
        return `${pathD} L ${last.x} ${bottomY} L ${first.x} ${bottomY} Z`;
    }, [pathD, points]);

    if (!data || data.length === 0) {
        return (
            <div className="h-48 flex items-center justify-center text-slate-400 text-xs">
                কোনো ট্রেন্ড ডেটা পাওয়া যায়নি
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {/* Chart Toolbar */}
            <div className="flex items-center justify-between">
                <div>
                    <h4 className="text-sm font-bold text-slate-800">১৪ দিনের পারফরম্যান্স ট্রেন্ড</h4>
                    <p className="text-xs text-slate-500">বিক্রয় এবং অর্ডারের দৈনন্দিন পরিসংখ্যান</p>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200/80 text-xs">
                    <button
                        onClick={() => setViewMode("sales")}
                        className={`px-2.5 py-1 rounded-md font-medium transition ${
                            viewMode === "sales" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        বিক্রয় (৳)
                    </button>
                    <button
                        onClick={() => setViewMode("count")}
                        className={`px-2.5 py-1 rounded-md font-medium transition ${
                            viewMode === "count" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        অর্ডার (সংখ্যা)
                    </button>
                </div>
            </div>

            {/* SVG Canvas */}
            <div className="relative bg-slate-50/50 rounded-xl p-3 border border-slate-100 overflow-hidden">
                <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
                    <defs>
                        <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#059669" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#059669" stopOpacity="0.0" />
                        </linearGradient>
                    </defs>

                    {/* Horizontal grid lines */}
                    <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="#e2e8f0" strokeDasharray="3 3" />
                    <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="#e2e8f0" strokeDasharray="3 3" />
                    <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#cbd5e1" />

                    {/* Area fill */}
                    {areaD && <path d={areaD} fill="url(#chartGradient)" />}

                    {/* Smooth Line */}
                    {pathD && (
                        <path
                            d={pathD}
                            fill="none"
                            stroke="#059669"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    )}

                    {/* Data dots */}
                    {points.map((pt, i) => (
                        <g key={i}>
                            <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={hoveredIdx === i ? 5 : 3}
                                className={`transition-all cursor-pointer ${
                                    hoveredIdx === i ? "fill-emerald-600 stroke-white stroke-2" : "fill-emerald-700"
                                }`}
                                onMouseEnter={() => setHoveredIdx(i)}
                                onMouseLeave={() => setHoveredIdx(null)}
                            />
                        </g>
                    ))}
                </svg>

                {/* Hover Tooltip */}
                {hoveredIdx !== null && points[hoveredIdx] && (
                    <div 
                        className="absolute top-2 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs shadow-lg flex items-center gap-2 pointer-events-none"
                    >
                        <span className="font-semibold">{points[hoveredIdx].item?.label}:</span>
                        <span className="text-emerald-400 font-bold tabular-nums">
                            {viewMode === "sales" 
                                ? `৳ ${points[hoveredIdx].val.toLocaleString()}` 
                                : `${points[hoveredIdx].val}টি অর্ডার`
                            }
                        </span>
                    </div>
                )}

                {/* X Axis labels */}
                <div className="flex justify-between items-center text-[11px] text-slate-400 px-2 mt-1">
                    <span>{data[0]?.label}</span>
                    <span>{data[Math.floor(data.length / 2)]?.label}</span>
                    <span>{data[data.length - 1]?.label}</span>
                </div>
            </div>
        </div>
    );
}

// Order Status Pipeline Bar
function OrderPipeline({ counts = {} }) {
    const stages = [
        { key: "PENDING", label: "অপেক্ষমান", count: counts.PENDING || 0, color: "text-amber-700 bg-amber-50 border-amber-200" },
        { key: "CONFIRMED", label: "নিশ্চিত", count: counts.CONFIRMED || 0, color: "text-blue-700 bg-blue-50 border-blue-200" },
        { key: "PACKED", label: "প্যাকিং", count: counts.PACKED || 0, color: "text-purple-700 bg-purple-50 border-purple-200" },
        { key: "SHIPPED", label: "কুরিয়ারে", count: counts.SHIPPED || 0, color: "text-indigo-700 bg-indigo-50 border-indigo-200" },
        { key: "DELIVERED", label: "ডেলিভার্ড", count: counts.DELIVERED || 0, color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
        { key: "CANCELLED", label: "বাতিল", count: counts.CANCELLED || 0, color: "text-rose-700 bg-rose-50 border-rose-200" },
    ];

    const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;

    return (
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="text-sm font-bold text-slate-900">অর্ডার প্রসেসিং লাইফসাইকেল</h3>
                    <p className="text-xs text-slate-500">চলতি অর্ডারের পর্যায়ক্রমিক বিবরণ</p>
                </div>
                <Link
                    href="/admin/orders"
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
                >
                    অর্ডার তালিকা <ChevronRight className="w-3.5 h-3.5" />
                </Link>
            </div>

            {/* Stage Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {stages.map((stage) => (
                    <Link
                        key={stage.key}
                        href={`/admin/orders?status=${stage.key}`}
                        className={`p-3 rounded-lg border text-center transition hover:shadow-xs active:scale-98 ${stage.color}`}
                    >
                        <p className="text-xs font-medium">{stage.label}</p>
                        <p className="text-xl font-bold mt-1 tabular-nums">{stage.count}</p>
                        <p className="text-[10px] opacity-75 mt-0.5">
                            {((stage.count / total) * 100).toFixed(0)}% মোট
                        </p>
                    </Link>
                ))}
            </div>
        </div>
    );
}

// Skeleton Loader
function DashboardSkeleton() {
    return (
        <div className="space-y-6 animate-pulse">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map(i => (
                    <div key={i} className="h-28 bg-slate-200/70 rounded-xl" />
                ))}
            </div>
            <div className="h-28 bg-slate-200/70 rounded-xl" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 h-80 bg-slate-200/70 rounded-xl" />
                <div className="h-80 bg-slate-200/70 rounded-xl" />
            </div>
        </div>
    );
}

export default function AdminDashboard() {
    const [stats, setStats] = useState({ revenue: 0, orders: 0, products: 0, users: 0, todayRevenue: 0, todayOrders: 0, lowStockCount: 0, outOfStockCount: 0 });
    const [profitSummary, setProfitSummary] = useState(null);
    const [adBreakdown, setAdBreakdown] = useState([]);
    const [statusCounts, setStatusCounts] = useState({});
    const [salesTrends, setSalesTrends] = useState([]);
    const [lowStockProducts, setLowStockProducts] = useState([]);
    const [recentOrders, setRecentOrders] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchDashboardData = async () => {
        setIsLoading(true);
        try {
            const res = await fetch("/api/admin/stats");
            const data = await res.json();
            if (data.ok) {
                setStats(data.data.stats || {});
                setProfitSummary(data.data.profitSummary || null);
                setAdBreakdown(data.data.adBreakdown || []);
                setStatusCounts(data.data.statusCounts || {});
                setSalesTrends(data.data.salesTrends || []);
                setLowStockProducts(data.data.lowStockProducts || []);
                setRecentOrders(data.data.recentOrders || []);
            } else {
                toast.error(data.message || "ড্যাশবোর্ড ডেটা লোড করা যায়নি");
            }
        } catch (error) {
            toast.error("সার্ভার কানেকশন ত্রুটি");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const formatCurrency = (amount) => {
        return `৳ ${(Number(amount) || 0).toLocaleString()}`;
    };

    const statusBadge = (status) => {
        switch (status) {
            case "PENDING": return "bg-amber-100 text-amber-800 border-amber-200";
            case "CONFIRMED": return "bg-blue-100 text-blue-800 border-blue-200";
            case "PACKED": return "bg-purple-100 text-purple-800 border-purple-200";
            case "SHIPPED": return "bg-indigo-100 text-indigo-800 border-indigo-200";
            case "DELIVERED": return "bg-emerald-100 text-emerald-800 border-emerald-200";
            case "CANCELLED": return "bg-rose-100 text-rose-800 border-rose-200";
            default: return "bg-slate-100 text-slate-800 border-slate-200";
        }
    };

    return (
        <AdminShell>
            {/* Executive Welcome Banner */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
                            Pashora Shop লাইভ
                        </span>
                    </div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 tracking-tight">
                        স্বাগতম! আজকের ব্যবসায়িক সারসংক্ষেপ
                    </h1>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={fetchDashboardData}
                        disabled={isLoading}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
                        title="রিফ্রেশ করুন"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-emerald-600" : ""}`} />
                        রিফ্রেশ
                    </button>
                    <Link
                        href="/admin/orders/create"
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 transition shadow-xs"
                    >
                        <Plus className="w-4 h-4" />
                        নতুন অর্ডার
                    </Link>
                </div>
            </div>

            {isLoading ? (
                <DashboardSkeleton />
            ) : (
                <div className="space-y-6">
                    {/* KPI Metrics Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <StatCard
                            title="মোট অর্জিত বিক্রয়"
                            value={formatCurrency(stats.revenue)}
                            subtext={`আজকের বিক্রয়: ${formatCurrency(stats.todayRevenue)}`}
                            icon={DollarSign}
                            accent="emerald"
                            badge="Delivered"
                        />
                        <StatCard
                            title="মোট অর্ডার"
                            value={`${stats.orders} টি`}
                            subtext={`আজকের নতুন অর্ডার: ${stats.todayOrders || 0} টি`}
                            icon={ShoppingBag}
                            accent="blue"
                        />
                        <StatCard
                            title="সক্রিয় প্রোডাক্ট"
                            value={`${stats.products} টি`}
                            subtext={`${lowStockProducts.length}টি প্রোডাক্টের স্টক কম`}
                            icon={Box}
                            accent="purple"
                        />
                        <StatCard
                            title="নিবন্ধিত গ্রাহক"
                            value={`${stats.users} জন`}
                            subtext="স্টোর মেম্বার ও কাস্টমার"
                            icon={Users}
                            accent="amber"
                        />
                    </div>

                    {/* Order Fulfillment Pipeline */}
                    <OrderPipeline counts={statusCounts} />

                    {/* Chart & Daily Operations Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Sales Trend Chart (2 columns) */}
                        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
                            <SalesTrendChart data={salesTrends} />
                        </div>

                        {/* Quick Operations & Shortcuts */}
                        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 mb-1">দৈনন্দিন অ্যাকশন শর্টকাট</h3>
                                <p className="text-xs text-slate-500 mb-4">দ্রুত ব্যবস্থাপনার প্রয়োজনীয় লিংক</p>

                                <div className="space-y-2">
                                    <Link
                                        href="/admin/inbox"
                                        className="group p-3 rounded-lg border border-slate-200/80 hover:border-emerald-300 hover:bg-emerald-50/40 flex items-center justify-between text-xs transition"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                                                <MessageSquare className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-800">সোশ্যাল ইনবক্স</p>
                                                <p className="text-[11px] text-slate-500">গ্রাহকের লাইভ মেসেজ ও চ্যাট</p>
                                            </div>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 transition" />
                                    </Link>

                                    <Link
                                        href="/admin/orders?status=PENDING"
                                        className="group p-3 rounded-lg border border-slate-200/80 hover:border-amber-300 hover:bg-amber-50/40 flex items-center justify-between text-xs transition"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                                                <Clock className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-800">পেন্ডিং অর্ডার কনফার্ম</p>
                                                <p className="text-[11px] text-slate-500">{statusCounts.PENDING || 0}টি অর্ডার অপেক্ষমান</p>
                                            </div>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-700 transition" />
                                    </Link>

                                    <Link
                                        href="/admin/shipping"
                                        className="group p-3 rounded-lg border border-slate-200/80 hover:border-indigo-300 hover:bg-indigo-50/40 flex items-center justify-between text-xs transition"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                                                <Truck className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-800">Steadfast শিপমেন্ট</p>
                                                <p className="text-[11px] text-slate-500">কুরিয়ার বুকিং ও ট্র্যাকিং</p>
                                            </div>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-700 transition" />
                                    </Link>
                                </div>
                            </div>

                            <div className="mt-4 pt-4 border-t border-slate-100">
                                <Link
                                    href="/admin/settings"
                                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition"
                                >
                                    স্টোর সেটিংস কনফিগার করুন
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Split: Recent Orders & Low Stock Alerts */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Recent Orders (2 columns) */}
                        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
                            <div className="flex justify-between items-center mb-4">
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900">সাম্প্রতিক অর্ডারসমূহ</h3>
                                    <p className="text-xs text-slate-500">সর্বশেষ প্রাপ্ত অর্ডারের সংক্ষিপ্ত তালিকা</p>
                                </div>
                                <Link
                                    href="/admin/orders"
                                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
                                >
                                    সব অর্ডার <ChevronRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-xs text-left">
                                    <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-100">
                                        <tr>
                                            <th className="py-2.5 px-3">অর্ডার #</th>
                                            <th className="py-2.5 px-3">গ্রাহক</th>
                                            <th className="py-2.5 px-3">তারিখ</th>
                                            <th className="py-2.5 px-3">মূল্য</th>
                                            <th className="py-2.5 px-3">স্ট্যাটাস</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {recentOrders.map((order) => (
                                            <tr key={order.id} className="hover:bg-slate-50/70 transition">
                                                <td className="py-3 px-3 font-semibold">
                                                    <Link
                                                        href={`/admin/orders/${order.id}`}
                                                        className="text-emerald-700 hover:text-emerald-900 hover:underline font-mono"
                                                    >
                                                        {order.orderNumber}
                                                    </Link>
                                                </td>
                                                <td className="py-3 px-3">
                                                    <p className="font-medium text-slate-900">{order.customerName}</p>
                                                    {order.phone && <p className="text-[10px] text-slate-400 font-mono">{order.phone}</p>}
                                                </td>
                                                <td className="py-3 px-3 text-slate-500">
                                                    {new Date(order.createdAt).toLocaleDateString()}
                                                </td>
                                                <td className="py-3 px-3 font-bold text-slate-900 tabular-nums">
                                                    {formatCurrency(order.total)}
                                                </td>
                                                <td className="py-3 px-3">
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge(order.status)}`}>
                                                        {order.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}

                                        {recentOrders.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="py-8 text-center text-slate-400">
                                                    কোনো সাম্প্রতিক অর্ডার পাওয়া যায়নি।
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Low Stock Alerts (1 column) */}
                        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
                            <div className="flex justify-between items-center mb-4">
                                <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                                        <AlertTriangle className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">স্টক সতর্কতা</h3>
                                        <p className="text-[11px] text-slate-500">
                                            {stats.outOfStockCount > 0 ? `${stats.outOfStockCount}টি স্টক শেষ • ` : ""}
                                            {stats.lowStockCount || 0}টি লো-স্টক (≤৫)
                                        </p>
                                    </div>
                                </div>
                                <Link
                                    href="/admin/inventory"
                                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                                >
                                    ম্যানেজ
                                </Link>
                            </div>

                            <div className="space-y-3">
                                {lowStockProducts.map((prod) => (
                                    <div
                                        key={prod.id}
                                        className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition flex items-center justify-between text-xs"
                                    >
                                        <div className="min-w-0 pr-2">
                                            <p className="font-semibold text-slate-800 truncate">{prod.name}</p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <div className="w-20 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                                    <div 
                                                        className="bg-rose-500 h-full rounded-full" 
                                                        style={{ width: `${Math.min(100, (Math.max(0, prod.stock) / 5) * 100)}%` }} 
                                                    />
                                                </div>
                                                <span className="text-[10px] text-rose-600 font-bold tabular-nums">
                                                    {prod.stock <= 0 ? "স্টক শেষ (0)" : `${prod.stock}টি বাকি`}
                                                </span>
                                            </div>
                                        </div>

                                        <Link
                                            href={`/admin/products/${prod.id}/edit`}
                                            className="px-2 py-1 rounded bg-white border border-slate-200 hover:border-emerald-500 text-slate-700 text-[11px] font-semibold shrink-0"
                                        >
                                            রিস্টক
                                        </Link>
                                    </div>
                                ))}

                                {lowStockProducts.length === 0 && (
                                    <div className="py-8 text-center text-slate-400 text-xs">
                                        <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1.5 opacity-80" />
                                        সব প্রোডাক্টের পর্যাপ্ত স্টক রয়েছে
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* 30-Day Net Profit & Ad Source ROI */}
                    {profitSummary && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">৩০ দিনের নেট প্রফিট সারসংক্ষেপ</h3>
                                        <p className="text-xs text-slate-500">
                                            ডেলিভার্ড অর্ডার ({profitSummary.deliveredCount30d}টি) থেকে পণ্যের ক্রয়মূল্য, ডেলিভারি চার্জ ও রিটার্ন লস বাদ দিয়ে হিসাব
                                        </p>
                                    </div>
                                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                                        profitSummary.netProfit30d >= 0
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                            : "bg-rose-50 text-rose-700 border-rose-200"
                                    }`}>
                                        মার্জিন: {profitSummary.netMargin30d}%
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                                        <p className="text-slate-500">মোট বিক্রি</p>
                                        <p className="font-bold text-slate-900 text-sm mt-1 tabular-nums">{formatCurrency(profitSummary.revenue30d)}</p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                                        <p className="text-slate-500">ক্রয়মূল্য (COGS)</p>
                                        <p className="font-bold text-slate-900 text-sm mt-1 tabular-nums">{formatCurrency(profitSummary.cogs30d)}</p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                                        <p className="text-slate-500">ডেলিভারি ফি</p>
                                        <p className="font-bold text-slate-900 text-sm mt-1 tabular-nums">{formatCurrency(profitSummary.deliveryFees30d)}</p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-rose-50/60 border border-rose-100">
                                        <p className="text-rose-600">রিটার্ন লস ({profitSummary.returnedCount30d})</p>
                                        <p className="font-bold text-rose-700 text-sm mt-1 tabular-nums">{formatCurrency(profitSummary.returnLoss30d)}</p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                                        <p className="text-emerald-700 font-semibold">নেট প্রফিট</p>
                                        <p className="font-black text-emerald-800 text-sm mt-1 tabular-nums">{formatCurrency(profitSummary.netProfit30d)}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
                                <h3 className="text-sm font-bold text-slate-900 mb-1">অর্ডার সোর্স (৩০ দিন)</h3>
                                <p className="text-xs text-slate-500 mb-3">চ্যানেল ও অ্যাড অনুযায়ী বিক্রি</p>
                                <div className="space-y-2">
                                    {adBreakdown.length > 0 ? adBreakdown.map((item) => (
                                        <div key={item.source} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                                            <div>
                                                <span className="font-bold text-slate-800">{item.source}</span>
                                                <span className="ml-2 text-slate-500">({item.orders} অর্ডার)</span>
                                            </div>
                                            <span className="font-bold text-emerald-700 tabular-nums">{formatCurrency(item.revenue)}</span>
                                        </div>
                                    )) : (
                                        <p className="text-xs text-slate-400 py-4 text-center">কোনো ডেটা পাওয়া যায়নি</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </AdminShell>
    );
}

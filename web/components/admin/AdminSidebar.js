"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import {
    LayoutDashboard, Settings, Layers, Box, Tag, Image as ImageIcon,
    ShoppingCart, Truck, Users, Activity, FileText, Gift, Star,
    Monitor, DollarSign, ToggleLeft, BarChart, LogOut, List, TrendingUp, Mail, Ban, Calculator,
    MessageSquare, ChevronDown, ChevronRight, Search, ExternalLink, Sparkles, Clock
} from "lucide-react";
import { signOut, useSession } from "next-auth/react";

// Categorized Navigation Structure
const NAV_GROUPS = [
    {
        id: "overview",
        label: "Overview",
        items: [
            { title: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
            { title: "Social Inbox", href: "/admin/inbox", icon: MessageSquare, staffAllowed: true, badge: "Live", badgeColor: "bg-emerald-100 text-emerald-800" },
        ]
    },
    {
        id: "orders",
        label: "Orders & Logistics",
        items: [
            { title: "Orders", href: "/admin/orders", icon: ShoppingCart, staffAllowed: true },
            { title: "Pre-Orders", href: "/admin/pre-orders", icon: Clock },
            { title: "Abandoned Carts", href: "/admin/abandoned-carts", icon: ShoppingCart },
            { title: "Timeline", href: "/admin/order-timeline", icon: Activity, featureKey: "orderTimeline" },
            { title: "Shipping (Steadfast)", href: "/admin/shipping", icon: Truck, featureKey: "shipping" },
            { title: "Payments", href: "/admin/payments", icon: DollarSign, featureKey: "payments" },
        ]
    },
    {
        id: "catalog",
        label: "Catalog & Stock",
        items: [
            { title: "Products", href: "/admin/products", icon: Box },
            { title: "Categories", href: "/admin/categories", icon: Layers },
            { title: "Sub Groups", href: "/admin/subcategory-groups", icon: Layers },
            { title: "Sub Items", href: "/admin/subcategory-items", icon: Layers },
            { title: "Inventory", href: "/admin/inventory", icon: Box, featureKey: "inventory" },
            { title: "Variants", href: "/admin/variants", icon: Tag, featureKey: "variants" },
            { title: "Pricing & Discounts", href: "/admin/pricing", icon: DollarSign, featureKey: "pricing" },
            { title: "Media & Images", href: "/admin/images", icon: ImageIcon, featureKey: "images" },
        ]
    },
    {
        id: "marketing",
        label: "Marketing & Growth",
        items: [
            { title: "Flash Sale", href: "/admin/flash-sale", icon: Sparkles },
            { title: "Coupons", href: "/admin/coupons", icon: Gift },
            { title: "Banners", href: "/admin/banners", icon: Monitor, featureKey: "banners" },
            { title: "Homepage Layout", href: "/admin/homepage", icon: Monitor },
            { title: "Landing Pages", href: "/admin/landing-pages", icon: FileText },
            { title: "Affiliates", href: "/admin/affiliates", icon: TrendingUp },
            { title: "Reviews", href: "/admin/reviews", icon: Star },
            { title: "Feed Export", href: "/admin/feed-export", icon: FileText, featureKey: "feedExport" },
        ]
    },
    {
        id: "crm",
        label: "Customers & CRM",
        items: [
            { title: "Users & Customers", href: "/admin/users", icon: Users },
            { title: "Contact Messages", href: "/admin/contact-messages", icon: Mail },
            { title: "Blacklist", href: "/admin/blacklist", icon: Ban },
            { title: "Tracking & Analytics", href: "/admin/tracking", icon: BarChart, featureKey: "tracking" },
            { title: "Activity Logs", href: "/admin/activity-logs", icon: Activity },
        ]
    },
    {
        id: "system",
        label: "Tools & Settings",
        items: [
            { title: "Profit Calculator", href: "/admin/calculator", icon: Calculator },
            { title: "Investments", href: "/admin/investments", icon: DollarSign },
            { title: "Feature Toggles", href: "/admin/features", icon: ToggleLeft },
            { title: "Settings Hub", href: "/admin/settings", icon: Settings },
        ]
    }
];

export default function AdminSidebar({ isOpen, setIsOpen, isMobile }) {
    const pathname = usePathname();
    const { data: session } = useSession();
    const userRole = session?.user?.role || "ADMIN";
    const [toggles, setToggles] = useState({});
    const [isLoaded, setIsLoaded] = useState(false);
    const [filterQuery, setFilterQuery] = useState("");
    const [collapsedGroups, setCollapsedGroups] = useState({});

    useEffect(() => {
        const fetchToggles = async () => {
            try {
                const res = await fetch("/api/admin/features");
                const data = await res.json();
                if (data.ok) {
                    setToggles(data.data);
                }
            } catch (error) {
                console.error("Failed to load toggles");
            } finally {
                setIsLoaded(true);
            }
        };
        fetchToggles();
    }, []);

    const toggleGroup = (groupId) => {
        setCollapsedGroups(prev => ({
            ...prev,
            [groupId]: !prev[groupId]
        }));
    };

    // Filter items based on role, feature toggles, and user search
    const filteredGroups = useMemo(() => {
        const query = filterQuery.toLowerCase().trim();

        return NAV_GROUPS.map(group => {
            const visibleItems = group.items.filter(item => {
                if (userRole === "MODERATOR" && !item.staffAllowed) return false;
                if (item.featureKey && isLoaded && !toggles[item.featureKey]) return false;
                if (!query) return true;
                return item.title.toLowerCase().includes(query);
            });

            return {
                ...group,
                items: visibleItems
            };
        }).filter(group => group.items.length > 0);
    }, [userRole, toggles, isLoaded, filterQuery]);

    const userName = session?.user?.name || "Admin";
    const userEmail = session?.user?.email || "";
    const userInitials = userName.slice(0, 2).toUpperCase();

    return (
        <aside
            className={`fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 text-slate-200 border-r border-slate-800 transform transition-transform duration-300 ease-in-out ${
                isOpen ? 'translate-x-0' : '-translate-x-full'
            } md:translate-x-0 md:static md:h-screen flex flex-col shadow-xl md:shadow-none`}
        >
            {/* Header / Brand */}
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/40 shrink-0">
                <Link href="/admin/dashboard" className="flex items-center gap-2.5 group">
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-base shadow-sm group-hover:bg-emerald-500 transition">
                        P
                    </div>
                    <div>
                        <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-100 text-sm tracking-tight">
                                Pashora Shop
                            </span>
                            <span className="px-1.5 py-0.2 text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 rounded border border-emerald-500/20">
                                Pro
                            </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium">Control Center</p>
                    </div>
                </Link>

                <Link
                    href="/"
                    target="_blank"
                    className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition"
                    title="Live Storefront দেখুন"
                >
                    <ExternalLink className="w-4 h-4" />
                </Link>
            </div>

            {/* Quick Menu Filter */}
            <div className="px-3 pt-3 pb-2 shrink-0">
                <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="মেনু খুঁজুন... (Search)"
                        value={filterQuery}
                        onChange={(e) => setFilterQuery(e.target.value)}
                        className="w-full bg-slate-800/80 text-xs text-slate-200 placeholder-slate-400 pl-8 pr-3 py-1.5 rounded-lg border border-slate-700/60 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                    />
                    {filterQuery && (
                        <button
                            onClick={() => setFilterQuery("")}
                            className="absolute right-2.5 top-2 text-[10px] text-slate-400 hover:text-white"
                        >
                            ✕
                        </button>
                    )}
                </div>
            </div>

            {/* Nav Groups Scrollable Area */}
            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4 custom-scrollbar">
                {filteredGroups.map((group) => {
                    const isCollapsed = Boolean(collapsedGroups[group.id] && !filterQuery);

                    return (
                        <div key={group.id} className="space-y-1">
                            {/* Group Header */}
                            <button
                                onClick={() => toggleGroup(group.id)}
                                className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200 transition"
                            >
                                <span>{group.label}</span>
                                {isCollapsed ? (
                                    <ChevronRight className="w-3 h-3 text-slate-500" />
                                ) : (
                                    <ChevronDown className="w-3 h-3 text-slate-500" />
                                )}
                            </button>

                            {/* Group Items */}
                            {!isCollapsed && (
                                <nav className="space-y-0.5">
                                    {group.items.map((item) => {
                                        const Icon = item.icon;
                                        const isActive = pathname === item.href || (item.href !== "/admin/dashboard" && pathname.startsWith(item.href));

                                        return (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                onClick={() => {
                                                    if (isMobile && setIsOpen) setIsOpen(false);
                                                }}
                                                className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                                    isActive
                                                        ? 'bg-emerald-600 text-white font-semibold shadow-sm'
                                                        : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                                                }`}
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`} />
                                                    <span className="truncate">{item.title}</span>
                                                </div>

                                                {item.badge && (
                                                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                                                        isActive ? 'bg-white/20 text-white' : item.badgeColor || 'bg-slate-800 text-slate-300'
                                                    }`}>
                                                        {item.badge}
                                                    </span>
                                                )}
                                            </Link>
                                        );
                                    })}
                                </nav>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Footer Profile & Sign Out */}
            <div className="p-3 border-t border-slate-800 bg-slate-950/60 shrink-0">
                <div className="flex items-center justify-between mb-2.5 px-1">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-xs shrink-0">
                            {userInitials}
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-200 truncate">{userName}</p>
                            <span className="inline-block text-[10px] text-slate-400 font-medium">
                                {userRole === "MODERATOR" ? "Moderator" : "Super Admin"}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Link
                        href="/"
                        target="_blank"
                        className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-medium text-slate-300 bg-slate-800 hover:bg-slate-700/80 hover:text-white transition border border-slate-700/50"
                    >
                        <ExternalLink className="w-3 h-3" />
                        স্টোর ভিজিট
                    </Link>
                    <button
                        onClick={() => signOut({ callbackUrl: "/" })}
                        className="flex items-center justify-center p-1.5 rounded-lg text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 hover:text-rose-300 transition border border-rose-500/20"
                        title="Sign Out"
                    >
                        <LogOut className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            <style jsx global>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background-color: #334155;
                    border-radius: 9999px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background-color: #475569;
                }
            `}</style>
        </aside>
    );
}

"use client";

import { 
    Menu, Bell, Check, Trash2, X, ExternalLink, Plus, Search, 
    Truck, RefreshCw, ShoppingCart, Box, Tag, DollarSign, Command
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AdminTopbar({ toggleSidebar }) {
    const router = useRouter();
    const [notifications, setNotifications] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [steadfastBalance, setSteadfastBalance] = useState(null);
    const [isBalanceLoading, setIsBalanceLoading] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    const dropdownRef = useRef(null);
    const createMenuRef = useRef(null);
    const searchInputRef = useRef(null);

    // Fetch on mount & every 3m when tab is visible (reduces serverless invocations)
    useEffect(() => {
        fetchNotifications();
        fetchSteadfastBalance();

        const notifInterval = setInterval(() => {
            if (typeof document !== "undefined" && document.visibilityState === "visible") {
                fetchNotifications();
            }
        }, 180000);
        return () => clearInterval(notifInterval);
    }, []);

    // Global keyboard shortcut: Ctrl+K or Cmd+K
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "k") {
                e.preventDefault();
                setIsSearchOpen(prev => !prev);
            } else if (e.key === "Escape") {
                setIsSearchOpen(false);
                setIsOpen(false);
                setIsCreateOpen(false);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    useEffect(() => {
        if (isSearchOpen && searchInputRef.current) {
            setTimeout(() => searchInputRef.current?.focus(), 50);
        }
    }, [isSearchOpen]);

    // Close dropdowns on outside click
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
            if (createMenuRef.current && !createMenuRef.current.contains(event.target)) {
                setIsCreateOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const fetchNotifications = async () => {
        try {
            const res = await fetch("/api/admin/notifications");
            if (res.ok) {
                const data = await res.json();
                setNotifications(data.data || []);
            }
        } catch (error) {
            console.error("Failed to fetch notifications:", error);
        }
    };

    const fetchSteadfastBalance = async () => {
        setIsBalanceLoading(true);
        try {
            const res = await fetch("/api/admin/steadfast/balance");
            const data = await res.json();
            if (data.ok) {
                setSteadfastBalance(data.currentBalance);
            }
        } catch {
            // Silently retain last known
        } finally {
            setIsBalanceLoading(false);
        }
    };

    const markAsRead = async (id) => {
        try {
            const res = await fetch(`/api/admin/notifications/${id}`, { method: "PATCH" });
            if (res.ok) {
                setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
            }
        } catch (error) {
            console.error(error);
        }
    };

    const markAllAsRead = async () => {
        try {
            const unread = notifications.filter(n => !n.isRead);
            await Promise.all(unread.map(n => fetch(`/api/admin/notifications/${n.id}`, { method: "PATCH" })));
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
        } catch (error) {
            console.error(error);
        }
    };

    const deleteNotification = async (id) => {
        try {
            const res = await fetch(`/api/admin/notifications/${id}`, { method: "DELETE" });
            if (res.ok) {
                setNotifications(prev => prev.filter(n => n.id !== id));
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;
        const q = encodeURIComponent(searchQuery.trim());
        setIsSearchOpen(false);
        setSearchQuery("");
        router.push(`/admin/orders?search=${q}`);
    };

    const unreadCount = notifications.filter(n => !n.isRead).length;

    return (
        <header className="h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/90 flex items-center justify-between px-4 sticky top-0 z-20">
            {/* Left: Hamburger & Global Search */}
            <div className="flex items-center gap-3">
                <button
                    onClick={toggleSidebar}
                    className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition"
                    title="সাইডবার টগল করুন"
                >
                    <Menu className="w-5 h-5" />
                </button>

                {/* Quick Search Trigger */}
                <button
                    onClick={() => setIsSearchOpen(true)}
                    className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/80 hover:bg-slate-100 text-slate-500 hover:text-slate-800 text-xs transition shadow-2xs group w-48 md:w-64"
                >
                    <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600" />
                    <span className="flex-1 text-left truncate">অর্ডার বা প্রোডাক্ট খুঁজুন...</span>
                    <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono bg-white border border-slate-200 text-slate-500">
                        <Command className="w-2.5 h-2.5" /> K
                    </kbd>
                </button>
            </div>

            {/* Right: Actions, Steadfast Balance, Notifications */}
            <div className="flex items-center gap-2.5">
                {/* Steadfast Balance Pill */}
                <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-900 text-xs font-medium">
                    <Truck className="w-3.5 h-3.5 text-emerald-700" />
                    <span className="text-emerald-700 text-[11px] font-normal">Steadfast COD:</span>
                    <span className="font-bold tabular-nums">
                        {steadfastBalance !== null ? `৳ ${steadfastBalance.toLocaleString()}` : "..."}
                    </span>
                    <button
                        onClick={fetchSteadfastBalance}
                        disabled={isBalanceLoading}
                        className="text-emerald-700 hover:text-emerald-950 p-0.5 transition"
                        title="ব্যালেন্স রিফ্রেশ করুন"
                    >
                        <RefreshCw className={`w-3 h-3 ${isBalanceLoading ? "animate-spin" : ""}`} />
                    </button>
                </div>

                {/* Visit Storefront Link */}
                <Link
                    href="/"
                    target="_blank"
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 text-xs font-medium transition shadow-2xs"
                    title="মূল ওয়েবসাইট দেখুন"
                >
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                    স্টোর দেখুন
                </Link>

                {/* Quick Add Dropdown */}
                <div className="relative" ref={createMenuRef}>
                    <button
                        onClick={() => setIsCreateOpen(!isCreateOpen)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition active:scale-95"
                    >
                        <Plus className="w-4 h-4" />
                        <span className="hidden sm:inline">নতুন যুক্ত করুন</span>
                    </button>

                    {isCreateOpen && (
                        <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-200/80 py-1.5 z-50 text-xs animate-in fade-in slide-in-from-top-1">
                            <Link
                                href="/admin/orders/create"
                                onClick={() => setIsCreateOpen(false)}
                                className="flex items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                            >
                                <ShoppingCart className="w-4 h-4 text-emerald-600" />
                                <span>নতুন অর্ডার তৈরি</span>
                            </Link>
                            <Link
                                href="/admin/products/new"
                                onClick={() => setIsCreateOpen(false)}
                                className="flex items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                            >
                                <Box className="w-4 h-4 text-blue-600" />
                                <span>নতুন প্রোডাক্ট যোগ করুন</span>
                            </Link>
                            <Link
                                href="/admin/coupons"
                                onClick={() => setIsCreateOpen(false)}
                                className="flex items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                            >
                                <Tag className="w-4 h-4 text-purple-600" />
                                <span>ডিসকাউন্ট কুপন</span>
                            </Link>
                            <Link
                                href="/admin/flash-sale"
                                onClick={() => setIsCreateOpen(false)}
                                className="flex items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                            >
                                <DollarSign className="w-4 h-4 text-amber-600" />
                                <span>ফ্ল্যাশ সেল অফার</span>
                            </Link>
                        </div>
                    )}
                </div>

                {/* Notifications Popover */}
                <div className="relative" ref={dropdownRef}>
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 relative transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                        title="নোটিফিকেশন"
                    >
                        <Bell className="w-5 h-5" />
                        {unreadCount > 0 && (
                            <span className="absolute top-1.5 right-1.5 flex items-center justify-center min-w-[16px] h-4 px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full border-2 border-white">
                                {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                        )}
                    </button>

                    {/* Dropdown Menu */}
                    {isOpen && (
                        <div className="absolute top-full right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                            <div className="p-3.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/70">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-semibold text-slate-900 text-sm">নোটিফিকেশন</h3>
                                    {unreadCount > 0 && (
                                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                                            {unreadCount}টি নতুন
                                        </span>
                                    )}
                                </div>
                                {unreadCount > 0 && (
                                    <button
                                        onClick={markAllAsRead}
                                        className="text-xs text-emerald-700 hover:text-emerald-900 hover:underline font-medium"
                                    >
                                        সব পঠিত করুন
                                    </button>
                                )}
                            </div>

                            <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
                                {notifications.length === 0 ? (
                                    <div className="p-8 text-center text-slate-400">
                                        <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                        <p className="text-xs">কোনো নোটিফিকেশন নেই</p>
                                    </div>
                                ) : (
                                    notifications.map((n) => (
                                        <div
                                            key={n.id}
                                            className={`p-3.5 transition-colors flex gap-3 text-xs ${
                                                !n.isRead ? "bg-emerald-50/40" : "hover:bg-slate-50"
                                            }`}
                                        >
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between gap-1 mb-1">
                                                    <h4 className={`truncate ${!n.isRead ? "font-bold text-slate-900" : "font-medium text-slate-700"}`}>
                                                        {n.title}
                                                    </h4>
                                                    <span className="text-[10px] text-slate-400 shrink-0">
                                                        {n.createdAt && formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                                                    </span>
                                                </div>
                                                <p className="text-slate-600 line-clamp-2 leading-relaxed mb-2">
                                                    {n.message}
                                                </p>
                                                <div className="flex items-center gap-3">
                                                    {n.link && (
                                                        <Link
                                                            href={n.link}
                                                            onClick={() => setIsOpen(false)}
                                                            className="text-emerald-700 hover:text-emerald-900 font-semibold inline-flex items-center gap-1"
                                                        >
                                                            দেখুন <ExternalLink className="w-3 h-3" />
                                                        </Link>
                                                    )}
                                                    {!n.isRead && (
                                                        <button
                                                            onClick={() => markAsRead(n.id)}
                                                            className="text-slate-500 hover:text-slate-800"
                                                        >
                                                            পড়া হয়েছে
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => deleteNotification(n.id)}
                                                className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-slate-100 transition self-start"
                                                title="মুছে ফেলুন"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Quick Command Search Dialog Modal */}
            {isSearchOpen && (
                <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/40 backdrop-blur-xs">
                    <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                        <form onSubmit={handleSearchSubmit} className="p-3 border-b border-slate-100 flex items-center gap-3">
                            <Search className="w-5 h-5 text-slate-400" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                placeholder="অর্ডার #, গ্রাহকের নাম, ফোন বা প্রোডাক্ট খুঁজুন..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="flex-1 text-sm bg-transparent border-none outline-none text-slate-800 placeholder-slate-400"
                            />
                            <button
                                type="button"
                                onClick={() => setIsSearchOpen(false)}
                                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </form>

                        <div className="p-3 bg-slate-50/60 text-xs text-slate-500">
                            <p className="font-semibold text-slate-700 mb-2">কুইক ন্যাভিগেশন:</p>
                            <div className="grid grid-cols-2 gap-2">
                                <Link
                                    href="/admin/orders"
                                    onClick={() => setIsSearchOpen(false)}
                                    className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-500 text-slate-800 font-medium flex items-center gap-2"
                                >
                                    <ShoppingCart className="w-4 h-4 text-emerald-600" /> সব অর্ডার
                                </Link>
                                <Link
                                    href="/admin/products"
                                    onClick={() => setIsSearchOpen(false)}
                                    className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-500 text-slate-800 font-medium flex items-center gap-2"
                                >
                                    <Box className="w-4 h-4 text-blue-600" /> সব প্রোডাক্ট
                                </Link>
                                <Link
                                    href="/admin/inbox"
                                    onClick={() => setIsSearchOpen(false)}
                                    className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-500 text-slate-800 font-medium flex items-center gap-2"
                                >
                                    <Bell className="w-4 h-4 text-amber-600" /> সোশ্যাল ইনবক্স
                                </Link>
                                <Link
                                    href="/admin/inventory"
                                    onClick={() => setIsSearchOpen(false)}
                                    className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-500 text-slate-800 font-medium flex items-center gap-2"
                                >
                                    <Truck className="w-4 h-4 text-purple-600" /> স্টক ইনভেন্টরি
                                </Link>
                            </div>
                        </div>

                        <div className="px-3 py-2 bg-slate-100/70 border-t border-slate-200/80 text-[11px] text-slate-500 flex justify-between items-center">
                            <span><kbd className="font-mono bg-white px-1.5 py-0.5 rounded border">Enter</kbd> চাপুন খুঁজতে</span>
                            <span><kbd className="font-mono bg-white px-1.5 py-0.5 rounded border">ESC</kbd> চাপুন বন্ধ করতে</span>
                        </div>
                    </div>
                </div>
            )}
        </header>
    );
}

"use client";

import { useState, useEffect, Suspense } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { 
    Search, Loader2, Eye, Truck, Package, CheckCircle, XCircle, Clock, 
    ChevronLeft, ChevronRight, Plus, RefreshCw, Wallet, ShieldAlert, 
    ShieldCheck, Star, ExternalLink, Send, AlertTriangle, Trash2,
    Phone, MessageCircle, Copy, Check, Printer
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { buildTrackingMessage, getTrackingWhatsAppUrl } from "@/lib/tracking-message";
import { buildReviewRequestMessage } from "@/lib/review-message";

const statusColors = {
    PENDING: "bg-amber-50 text-amber-700 border-amber-200",
    CONFIRMED: "bg-blue-50 text-blue-700 border-blue-200",
    PACKED: "bg-purple-50 text-purple-700 border-purple-200",
    SHIPPED: "bg-indigo-50 text-indigo-700 border-indigo-200",
    DELIVERED: "bg-emerald-50 text-emerald-700 border-emerald-200",
    CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
};

function CustomerTrustBadge({ score, isAbnormal }) {
    const abnormalBadge = isAbnormal ? (
        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <ShieldAlert className="w-3 h-3 text-rose-600" />
            সন্দেহজনক অর্ডার
        </span>
    ) : null;

    let scoreBadge = null;

    if (score) {
        if (score.isBlacklisted) {
            scoreBadge = (
                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-bold bg-rose-600 text-white animate-pulse">
                    <ShieldAlert className="w-3 h-3" />
                    🚫 ব্লকলিস্টেড
                </span>
            );
        } else if (score.riskLevel === "HIGH_RISK") {
            scoreBadge = (
                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-semibold bg-rose-50 text-rose-700 border border-rose-300" title={`বাতিল: ${score.cancelledOrders}টি, ক্যানসেল রেট: ${score.cancelRate}%`}>
                    <AlertTriangle className="w-3 h-3 text-rose-600" />
                    ⚠️ হাই রিস্ক ({score.cancelRate}% বাতিল)
                </span>
            );
        } else if (score.riskLevel === "MODERATE_RISK") {
            scoreBadge = (
                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium bg-amber-50 text-amber-800 border border-amber-300" title={`সফল: ${score.deliveredOrders}, বাতিল: ${score.cancelledOrders}`}>
                    <AlertTriangle className="w-3 h-3 text-amber-600" />
                    সতর্কতা ({score.cancelRate}% বাতিল)
                </span>
            );
        } else if (score.riskLevel === "VIP") {
            scoreBadge = (
                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-800 border border-emerald-300" title={`${score.deliveredOrders}টি সফল ডেলিভারি`}>
                    <Star className="w-3 h-3 text-emerald-600 fill-emerald-600" />
                    VIP ক্রেতা ({score.deliveredOrders}টি সফল)
                </span>
            );
        } else if (score.riskLevel === "TRUSTED") {
            scoreBadge = (
                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium bg-emerald-50 text-emerald-700 border border-emerald-200" title={`${score.deliveredOrders}টি সফল ডেলিভারি`}>
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    বিশ্বস্ত ({score.deliveredOrders} সফল)
                </span>
            );
        } else {
            scoreBadge = (
                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    নতুন ক্রেতা
                </span>
            );
        }
    }

    if (!abnormalBadge && !scoreBadge) return null;

    return (
        <div className="flex flex-wrap items-center gap-1">
            {abnormalBadge}
            {scoreBadge}
        </div>
    );
}

function CourierHistoryBadge({ order, isChecking, onCheck }) {
    const fraud = order.steadfastFraud;

    if (fraud?.ok) {
        const taken = fraud.deliveryRatio !== null && fraud.deliveryRatio !== undefined ? Number(fraud.deliveryRatio) : null;
        const notTaken = fraud.returnRatio !== null && fraud.returnRatio !== undefined
            ? Number(fraud.returnRatio)
            : (fraud.cancellationRatio !== null && fraud.cancellationRatio !== undefined
                ? Number(fraud.cancellationRatio)
                : (taken !== null ? Math.max(0, 100 - taken) : 0));

        const takenColor = taken === null ? "text-slate-700" : taken >= 80 ? "text-emerald-700" : taken >= 50 ? "text-amber-700" : "text-rose-700";
        const notTakenColor = notTaken > 40 ? "text-rose-700" : notTaken > 15 ? "text-amber-700" : "text-emerald-700";

        return (
            <div className="mt-1.5 bg-slate-50 border border-slate-200/90 rounded-lg p-2 space-y-1 max-w-[230px]">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                    <div className="flex items-center gap-2 font-bold">
                        <span className={takenColor}>
                            নিয়েছে: {taken !== null ? `${taken}%` : "N/A"}
                        </span>
                        <span className="text-slate-300">|</span>
                        <span className={notTakenColor}>
                            নেয়নি: {notTaken}%
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => onCheck(order, true)}
                        disabled={isChecking}
                        className="text-slate-400 hover:text-indigo-600 p-0.5 rounded transition"
                        title="Steadfast কুরিয়ার হিস্ট্রি রিফ্রেশ করুন"
                    >
                        <RefreshCw className={`w-3 h-3 ${isChecking ? "animate-spin text-indigo-600" : ""}`} />
                    </button>
                </div>

                {taken !== null && (
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden flex">
                        <div className="bg-emerald-500 h-full" style={{ width: `${Math.min(100, Math.max(0, taken))}%` }} />
                        <div className="bg-rose-500 h-full" style={{ width: `${Math.min(100, Math.max(0, notTaken))}%` }} />
                    </div>
                )}

                <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500">
                    <span className="truncate" title={fraud.volumeRange || ""}>
                        {fraud.volumeRange && fraud.volumeRange !== "N/A" ? fraud.volumeRange : "Steadfast হিস্ট্রি"}
                    </span>
                    {fraud.totalReports > 0 && (
                        <span className="text-rose-600 font-bold shrink-0">
                            রিপোর্ট: {fraud.totalReports}টি
                        </span>
                    )}
                </div>
            </div>
        );
    }

    if (fraud?.isRateLimited) {
        return (
            <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2 py-1 w-fit">
                <span>⚠️ লিমিট শেষ</span>
                <button
                    type="button"
                    onClick={() => onCheck(order, true)}
                    disabled={isChecking}
                    className="font-bold underline hover:text-amber-900"
                >
                    পুনরায় চেক
                </button>
            </div>
        );
    }

    return (
        <div className="mt-1.5">
            <button
                type="button"
                onClick={() => onCheck(order, false)}
                disabled={isChecking || !order.phone}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2 py-1 rounded-md transition disabled:opacity-50"
                title="Steadfast কুরিয়ার থেকে কত % নিয়েছে / নেয়নি দেখুন"
            >
                {isChecking ? (
                    <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        চেক হচ্ছে...
                    </>
                ) : (
                    <>
                        <Truck className="w-3 h-3" />
                        কুরিয়ার হিস্ট্রি দেখুন
                    </>
                )}
            </button>
        </div>
    );
}

function AdminOrdersContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();

    const [orders, setOrders] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [pagination, setPagination] = useState({});

    // Steadfast state
    const [balance, setBalance] = useState(null);
    const [balanceLoading, setBalanceLoading] = useState(false);
    const [isSyncingAll, setIsSyncingAll] = useState(false);
    const [rowLoading, setRowLoading] = useState({}); // { [orderId]: 'dispatching' | 'syncing' | 'deleting' }

    // Multi-select for bulk dispatch & delete
    const [selectedOrderIds, setSelectedOrderIds] = useState([]);
    const [isBulkDispatching, setIsBulkDispatching] = useState(false);
    const [isBulkDeleting, setIsBulkDeleting] = useState(false);
    const [copiedOrderId, setCopiedOrderId] = useState(null);

    const handleCopyRowCustomerDetails = async (order) => {
        const textToCopy = `নাম: ${order.customerName || "N/A"}\nফোন: ${order.phone || "N/A"}\nঠিকানা: ${order.address || "N/A"}${order.city ? `, ${order.city}` : ""}\nঅর্ডার: #${order.orderNumber}\nমোট বিল: ৳${order.total || 0}`;
        
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(textToCopy);
            } else {
                const textArea = document.createElement("textarea");
                textArea.value = textToCopy;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand("copy");
                document.body.removeChild(textArea);
            }
            setCopiedOrderId(order.id);
            toast.success(`অর্ডার #${order.orderNumber} এর কাস্টমার তথ্য কপি হয়েছে!`);
            setTimeout(() => setCopiedOrderId(null), 2000);
        } catch {
            toast.error("তথ্য কপি করা যায়নি");
        }
    };

    // Params
    const status = searchParams.get("status") || "ALL";
    const search = searchParams.get("search") || "";
    const page = parseInt(searchParams.get("page") || "1");

    const updatePage = (p) => {
        const params = new URLSearchParams(searchParams);
        params.set("page", p);
        router.push(`${pathname}?${params.toString()}`);
    };

    useEffect(() => {
        fetchOrders();
    }, [status, search, page]);

    useEffect(() => {
        fetchSteadfastBalance();
    }, []);

    const fetchOrders = async () => {
        setIsLoading(true);
        try {
            const query = new URLSearchParams({ status, search, page, limit: 20 });
            const res = await fetch(`/api/admin/orders?${query}`);
            const data = await res.json();
            if (data.ok) {
                setOrders(data.data);
                setPagination(data.pagination);
                setSelectedOrderIds([]);
            }
        } catch (error) {
            toast.error("অর্ডারগুলো লোড করতে সমস্যা হয়েছে");
        } finally {
            setIsLoading(false);
        }
    };

    const fetchSteadfastBalance = async () => {
        setBalanceLoading(true);
        try {
            const res = await fetch("/api/admin/steadfast/balance");
            const data = await res.json();
            if (data.ok) {
                setBalance(data.currentBalance);
            }
        } catch {
            // Silently fail or keep previous
        } finally {
            setBalanceLoading(false);
        }
    };

    const handleSearch = (e) => {
        const term = e.target.value;
        const params = new URLSearchParams(searchParams);
        if (term) {
            params.set("search", term);
        } else {
            params.delete("search");
        }
        params.set("page", "1");
        router.push(`${pathname}?${params.toString()}`);
    };

    const handleStatusChange = (newStatus) => {
        const params = new URLSearchParams(searchParams);
        params.set("status", newStatus);
        params.set("page", "1");
        router.push(`${pathname}?${params.toString()}`);
    };

    // Single order dispatch to Steadfast
    const handleDispatchSingle = async (orderId, orderNumber) => {
        if (!confirm(`Order #${orderNumber} কি Steadfast কুরিয়ারে বুক করতে চান?`)) return;
        setRowLoading(prev => ({ ...prev, [orderId]: 'dispatching' }));
        try {
            const res = await fetch(`/api/admin/orders/${orderId}/steadfast`, {
                method: "POST"
            });
            const data = await res.json();
            if (data.ok) {
                toast.success(data.message || `বুকিং সম্পন্ন! ট্র্যাকিং: ${data.trackingCode}`);
                fetchOrders();
                fetchSteadfastBalance();
            } else {
                toast.error(data.message || "Steadfast বুকিং ব্যর্থ হয়েছে");
            }
        } catch (err) {
            toast.error("নেটওয়ার্ক সমস্যার কারণে বুকিং হয়নি");
        } finally {
            setRowLoading(prev => ({ ...prev, [orderId]: null }));
        }
    };

    // Single order sync from Steadfast
    const handleSyncSingle = async (orderId) => {
        setRowLoading(prev => ({ ...prev, [orderId]: 'syncing' }));
        try {
            const res = await fetch(`/api/admin/orders/${orderId}/steadfast/sync`, {
                method: "POST"
            });
            const data = await res.json();
            if (data.ok) {
                toast.success(data.message || "Steadfast স্ট্যাটাস সিঙ্ক হয়েছে");
                fetchOrders();
                fetchSteadfastBalance();
            } else {
                toast.error(data.message || "সিঙ্ক ব্যর্থ হয়েছে");
            }
        } catch {
            toast.error("নেটওয়ার্ক ত্রুটি");
        } finally {
            setRowLoading(prev => ({ ...prev, [orderId]: null }));
        }
    };

    // Send 1-click review request message for delivered order
    const handleSendReviewRequest = async (order) => {
        if (!order?.id) return;
        setRowLoading(prev => ({ ...prev, [order.id]: 'reviewing' }));
        try {
            const res = await fetch(`/api/admin/orders/${order.id}/review-request`, {
                method: "POST"
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
                toast.error(data.message || "রিভিউ মেসেজ পাঠানো যায়নি");
                return;
            }

            if (data.sentViaApi) {
                toast.success(data.message || "WhatsApp-এ অটোমেটিক রিভিউ মেসেজ পাঠানো হয়েছে!");
            } else {
                toast.success("WhatsApp-এ রিভিউ মেসেজ ওপেন হচ্ছে...");
                if (data.whatsappUrl) {
                    window.open(data.whatsappUrl, "_blank", "noopener,noreferrer");
                }
            }

            setOrders(prev => prev.map(o =>
                o.id === order.id ? { ...o, reviewRequestedAt: new Date().toISOString() } : o
            ));
        } catch {
            toast.error("নেটওয়ার্ক ত্রুটি");
        } finally {
            setRowLoading(prev => ({ ...prev, [order.id]: null }));
        }
    };

    // Check Steadfast courier history (taken % / not taken %) for an order
    const handleCheckCourierHistory = async (order, force = false) => {
        if (!order?.phone) return;
        setRowLoading(prev => ({ ...prev, [order.id]: 'fraud' }));
        try {
            const res = await fetch(
                `/api/admin/steadfast/fraud-check?phone=${encodeURIComponent(order.phone)}&orderId=${order.id}${force ? "&force=true" : ""}`
            );
            const data = await res.json();
            if (data.ok) {
                const targetPhone = formatCleanPhone(order.phone);
                setOrders(prev => prev.map(o => {
                    if (o.id === order.id || (targetPhone && formatCleanPhone(o.phone) === targetPhone)) {
                        return { ...o, steadfastFraud: data };
                    }
                    return o;
                }));
                const taken = data.deliveryRatio !== null && data.deliveryRatio !== undefined ? `${data.deliveryRatio}%` : "N/A";
                const notTaken = data.returnRatio !== null && data.returnRatio !== undefined ? `${data.returnRatio}%` : "0%";
                toast.success(`কুরিয়ার হিস্ট্রি: নিয়েছে ${taken} | নেয়নি ${notTaken}`);
            } else {
                toast.error(data.message || "Steadfast থেকে কুরিয়ার হিস্ট্রি পাওয়া যায়নি");
                if (data.isRateLimited) {
                    setOrders(prev => prev.map(o => o.id === order.id ? { ...o, steadfastFraud: data } : o));
                }
            }
        } catch {
            toast.error("কুরিয়ার হিস্ট্রি চেক করতে সমস্যা হয়েছে");
        } finally {
            setRowLoading(prev => ({ ...prev, [order.id]: null }));
        }
    };

    // Sync all active shipped orders with Steadfast
    const handleSyncAllOrders = async () => {
        setIsSyncingAll(true);
        try {
            const res = await fetch("/api/admin/orders/steadfast/sync-all", {
                method: "POST"
            });
            const data = await res.json();
            if (data.ok) {
                toast.success(data.message || "সব কুরিয়ার স্ট্যাটাস আপডেট হয়েছে!");
                fetchOrders();
                fetchSteadfastBalance();
            } else {
                toast.error(data.message || "সিঙ্ক সম্পূর্ণ হয়নি");
            }
        } catch {
            toast.error("Steadfast সার্ভারের সাথে কানেক্ট করা যায়নি");
        } finally {
            setIsSyncingAll(false);
        }
    };

    // Bulk dispatch selected orders
    const handleBulkDispatch = async () => {
        if (selectedOrderIds.length === 0) return;
        if (!confirm(`সিলেক্ট করা ${selectedOrderIds.length}টি অর্ডার Steadfast কুরিয়ারে পাঠাতে চান?`)) return;

        setIsBulkDispatching(true);
        try {
            const res = await fetch("/api/admin/orders/steadfast/bulk-dispatch", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderIds: selectedOrderIds })
            });
            const data = await res.json();
            if (data.ok) {
                toast.success(data.message || `${data.successful?.length || 0}টি অর্ডার সফলভাবে পাঠানো হয়েছে!`);
                setSelectedOrderIds([]);
                fetchOrders();
                fetchSteadfastBalance();
            } else {
                toast.error(data.message || "বাল্ক বুকিং ব্যর্থ হয়েছে");
            }
        } catch {
            toast.error("বাল্ক বুকিং করতে সমস্যা হয়েছে");
        } finally {
            setIsBulkDispatching(false);
        }
    };

    // Single order delete
    const handleDeleteSingle = async (orderId, orderNumber) => {
        if (!confirm(`আপনি কি নিশ্চিতভাবে অর্ডার #${orderNumber} ডিলিট করতে চান?`)) return;

        setRowLoading(prev => ({ ...prev, [orderId]: 'deleting' }));
        try {
            const res = await fetch(`/api/admin/orders/${orderId}`, {
                method: "DELETE"
            });
            const data = await res.json();
            if (data.ok) {
                toast.success(data.message || `অর্ডার #${orderNumber} মুছে ফেলা হয়েছে!`);
                setOrders(prev => prev.filter(o => o.id !== orderId));
                setSelectedOrderIds(prev => prev.filter(id => id !== orderId));
            } else {
                toast.error(data.message || "ডিলিট করা সম্ভব হয়নি");
            }
        } catch {
            toast.error("নেটওয়ার্ক সমস্যা");
        } finally {
            setRowLoading(prev => ({ ...prev, [orderId]: null }));
        }
    };

    // Bulk delete selected orders
    const handleBulkDelete = async () => {
        if (selectedOrderIds.length === 0) return;
        if (!confirm(`নির্বাচিত ${selectedOrderIds.length}টি অর্ডার স্থায়ীভাবে ডিলিট করতে চান?`)) return;

        setIsBulkDeleting(true);
        try {
            const res = await fetch("/api/admin/orders", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderIds: selectedOrderIds })
            });
            const data = await res.json();
            if (data.ok) {
                toast.success(data.message || `${selectedOrderIds.length}টি অর্ডার ডিলিট করা হয়েছে!`);
                setOrders(prev => prev.filter(o => !selectedOrderIds.includes(o.id)));
                setSelectedOrderIds([]);
            } else {
                toast.error(data.message || "ডিলিট করতে সমস্যা হয়েছে");
            }
        } catch {
            toast.error("নেটওয়ার্ক ত্রুটি");
        } finally {
            setIsBulkDeleting(false);
        }
    };

    // Checkbox toggles
    const handleToggleSelectAll = () => {
        if (selectedOrderIds.length === orders.length) {
            setSelectedOrderIds([]);
        } else {
            setSelectedOrderIds(orders.map(o => o.id));
        }
    };

    const handleToggleSelectRow = (id) => {
        setSelectedOrderIds(prev => 
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        );
    };

    // Clean phone number for WhatsApp & Call
    const formatCleanPhone = (raw) => {
        const digits = String(raw || "").replace(/\D/g, "");
        if (!digits) return null;
        if (digits.startsWith("01")) return `88${digits}`;
        if (digits.startsWith("1")) return `880${digits}`;
        if (digits.startsWith("8801")) return digits;
        return digits;
    };

    return (
        <AdminShell title="অর্ডার ব্যবস্থাপনা" description="সব অর্ডারের তালিকা, কুরিয়ার বুকিং ও গ্রাহক ট্র্যাকিং">
            {/* Steadfast Top Widget & Control Bar */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                {/* Steadfast COD Balance Card */}
                <div className="bg-slate-900 text-white rounded-xl p-4.5 border border-slate-800 shadow-xs flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                            <Wallet className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-xs text-slate-400 font-medium">Steadfast COD ব্যালেন্স</p>
                            <h4 className="text-xl font-bold tracking-tight text-white tabular-nums mt-0.5">
                                {balance !== null ? `৳ ${balance.toLocaleString()}` : "..."}
                            </h4>
                        </div>
                    </div>
                    <button
                        onClick={fetchSteadfastBalance}
                        disabled={balanceLoading}
                        title="রিলোড ব্যালেন্স"
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition disabled:opacity-50"
                    >
                        <RefreshCw className={`w-4 h-4 ${balanceLoading ? "animate-spin text-emerald-400" : ""}`} />
                    </button>
                </div>

                {/* Auto Status Sync Card */}
                <div className="bg-white border border-slate-200/90 rounded-xl p-4.5 shadow-xs flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                            <Truck className="w-5 h-5" />
                        </div>
                        <div>
                            <h5 className="text-sm font-bold text-slate-900">Steadfast লাইভ ট্র্যাকিং</h5>
                            <p className="text-xs text-slate-500">সব শিপমেন্টের স্ট্যাটাস অটো সিঙ্ক</p>
                        </div>
                    </div>
                    <button
                        onClick={handleSyncAllOrders}
                        disabled={isSyncingAll}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50 shadow-xs"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${isSyncingAll ? "animate-spin" : ""}`} />
                        {isSyncingAll ? "সিঙ্ক হচ্ছে..." : "Sync All"}
                    </button>
                </div>

                {/* Bulk Actions (Courier Dispatch & Delete) */}
                <div className="bg-white border border-slate-200/90 rounded-xl p-4.5 shadow-xs flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                            selectedOrderIds.length > 0 ? "bg-rose-50 text-rose-600" : "bg-slate-100 text-slate-600"
                        }`}>
                            {selectedOrderIds.length > 0 ? <Trash2 className="w-5 h-5" /> : <Send className="w-5 h-5" />}
                        </div>
                        <div>
                            <h5 className="text-sm font-bold text-slate-900">
                                {selectedOrderIds.length > 0 ? `সিলেক্টেড (${selectedOrderIds.length})` : "বাল্ক অ্যাকশন"}
                            </h5>
                            <p className="text-xs text-slate-500">
                                {selectedOrderIds.length > 0 
                                    ? "এক ক্লিকে বুক বা ডিলিট করুন" 
                                    : "চেকবক্স দিয়ে একাধিক অর্ডার সিলেক্ট করুন"}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {selectedOrderIds.length > 0 && (
                            <>
                                <Link
                                    href={`/admin/orders/print?ids=${selectedOrderIds.join(",")}`}
                                    target="_blank"
                                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-xs"
                                    title="নির্বাচিত অর্ডারগুলোর লেবেল বা ইনভয়েস প্রিন্ট করুন"
                                >
                                    <Printer className="w-3.5 h-3.5" />
                                    প্রিন্ট ({selectedOrderIds.length})
                                </Link>
                                <button
                                    onClick={handleBulkDelete}
                                    disabled={isBulkDeleting}
                                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-40 shadow-xs"
                                    title="নির্বাচিত অর্ডারগুলো ডিলিট করুন"
                                >
                                    {isBulkDeleting ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                        <Trash2 className="w-3.5 h-3.5" />
                                    )}
                                    ডিলিট ({selectedOrderIds.length})
                                </button>
                            </>
                        )}
                        <button
                            onClick={handleBulkDispatch}
                            disabled={selectedOrderIds.length === 0 || isBulkDispatching}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
                        >
                            {isBulkDispatching ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                                <Truck className="w-3.5 h-3.5" />
                            )}
                            Send {selectedOrderIds.length > 0 ? `(${selectedOrderIds.length})` : ""}
                        </button>
                    </div>
                </div>
            </div>

            {/* Table Card Container */}
            <div className="bg-white rounded-xl shadow-xs border border-slate-200/90 flex flex-col min-h-[600px] overflow-hidden">
                {/* Status Tabs & Search Bar */}
                <div className="p-4 border-b border-slate-100 space-y-3 bg-slate-50/40">
                    {/* Status Tabs */}
                    <div className="flex flex-wrap gap-1.5">
                        {[
                            { key: "ALL", label: "সব অর্ডার" },
                            { key: "PENDING", label: "পেন্ডিং" },
                            { key: "CONFIRMED", label: "কনফার্মড" },
                            { key: "PACKED", label: "প্যাকিং" },
                            { key: "SHIPPED", label: "কুরিয়ারে" },
                            { key: "DELIVERED", label: "ডেলিভার্ড" },
                            { key: "CANCELLED", label: "বাতিল" },
                            { key: "ABNORMAL", label: "সন্দেহজনক" },
                        ].map(s => {
                            const isActive = status === s.key;
                            return (
                                <button
                                    key={s.key}
                                    onClick={() => handleStatusChange(s.key)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                        isActive
                                            ? "bg-slate-900 text-white shadow-xs"
                                            : "bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/80"
                                    }`}
                                >
                                    {s.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Search & Actions Bar */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-1">
                        <div className="relative max-w-md w-full">
                            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="অর্ডার #, কাস্টমারের নাম বা ফোন নম্বর খুঁজুন..."
                                defaultValue={search}
                                onBlur={handleSearch}
                                onKeyDown={(e) => e.key === "Enter" && handleSearch(e)}
                                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-xs bg-white outline-none transition shadow-2xs"
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <Link
                                href="/admin/orders/create"
                                className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap shadow-xs"
                            >
                                <Plus className="w-3.5 h-3.5" /> ম্যানুয়াল অর্ডার তৈরি
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Orders Table (Desktop) & Cards (Mobile) */}
                <div className="flex-1">
                    {isLoading ? (
                        <div className="flex flex-col justify-center items-center py-24">
                            <Loader2 className="w-7 h-7 animate-spin text-emerald-600 mb-2" />
                            <p className="text-xs text-slate-500">অর্ডার লোড হচ্ছে...</p>
                        </div>
                    ) : orders.length === 0 ? (
                        <div className="text-center py-24 text-slate-400 text-xs">
                            <Package className="w-10 h-10 mx-auto mb-2 opacity-30" />
                            <p className="font-semibold text-slate-600 text-sm">কোনো অর্ডার পাওয়া যায়নি</p>
                            <p className="mt-1">অন্য কোনো ফিল্টার বা সার্চ দিয়ে চেষ্টা করুন।</p>
                        </div>
                    ) : (
                        <>
                        {/* Mobile Card View */}
                        <div className="md:hidden divide-y divide-slate-200/80">
                            <div className="px-4 py-2.5 bg-slate-50/90 flex items-center justify-between text-[11px] font-semibold text-slate-600 border-b border-slate-200/80">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={orders.length > 0 && selectedOrderIds.length === orders.length}
                                        onChange={handleToggleSelectAll}
                                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                    />
                                    <span>সব সিলেক্ট করুন ({orders.length})</span>
                                </label>
                                <span>সর্বমোট অর্ডার</span>
                            </div>
                            {orders.map(order => {
                                const isRowSelected = selectedOrderIds.includes(order.id);
                                const isDispatched = Boolean(order.trackingNumber);
                                const isLoadingRow = rowLoading[order.id];
                                const cleanPhone = formatCleanPhone(order.phone);

                                return (
                                    <div key={order.id} className={`p-4 space-y-3 transition ${isRowSelected ? "bg-emerald-50/40" : "bg-white"}`}>
                                        {/* Top Row: Checkbox, Order#, Status, Date */}
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-start gap-2.5 min-w-0">
                                                <input
                                                    type="checkbox"
                                                    checked={isRowSelected}
                                                    onChange={() => handleToggleSelectRow(order.id)}
                                                    className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 shrink-0"
                                                />
                                                <div className="min-w-0">
                                                    <Link href={`/admin/orders/${order.id}`} className="font-mono text-xs font-bold text-emerald-700 hover:underline break-all">
                                                        {order.orderNumber}
                                                    </Link>
                                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                                        {new Date(order.createdAt).toLocaleDateString()}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${statusColors[order.status] || "bg-slate-100 text-slate-700"}`}>
                                                {order.status}
                                            </span>
                                        </div>

                                        {/* Customer + Contact + Trust Score */}
                                        <div className="bg-slate-50/80 rounded-xl p-3 border border-slate-100 space-y-1.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-bold text-xs text-slate-900 truncate">{order.customerName}</span>
                                                <span className="font-black text-sm text-slate-900 tabular-nums shrink-0">
                                                    ৳ {Number(order.total || 0).toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                                <div className="flex items-center gap-1.5">
                                                    <a href={`tel:${order.phone}`} className="text-xs font-mono text-slate-600 hover:text-blue-600">
                                                        {order.phone}
                                                    </a>
                                                    {cleanPhone && (
                                                        <>
                                                            <a
                                                                href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`হ্যালো ${order.customerName || ''}, Pashora Shop থেকে আপনার অর্ডার #${order.orderNumber} এর কনফার্মেশনের জন্য যোগাযোগ করছি।`)}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-emerald-600 p-1 rounded bg-white border border-emerald-200"
                                                                title="WhatsApp"
                                                            >
                                                                <MessageCircle className="w-3.5 h-3.5" />
                                                            </a>
                                                            <a
                                                                href={`tel:${order.phone}`}
                                                                className="text-blue-600 p-1 rounded bg-white border border-blue-200"
                                                                title="Call"
                                                            >
                                                                <Phone className="w-3.5 h-3.5" />
                                                            </a>
                                                        </>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopyRowCustomerDetails(order)}
                                                        className="text-slate-500 p-1 rounded bg-white border border-slate-200"
                                                        title="কপি করুন"
                                                    >
                                                        {copiedOrderId === order.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                                    </button>
                                                </div>
                                                <span className="text-[10px] font-bold text-slate-500">
                                                    {order.paymentMethod} • <span className={order.paymentStatus === "PAID" ? "text-emerald-600" : "text-amber-600"}>{order.paymentStatus}</span>
                                                </span>
                                            </div>
                                            <div>
                                                <CustomerTrustBadge score={order.customerScore} isAbnormal={order.isAbnormal} />
                                                <CourierHistoryBadge
                                                    order={order}
                                                    isChecking={isLoadingRow === 'fraud'}
                                                    onCheck={handleCheckCourierHistory}
                                                />
                                            </div>
                                        </div>

                                        {/* Steadfast & Actions */}
                                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                            {isDispatched ? (
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="font-mono text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded border border-slate-200">
                                                        {order.trackingNumber}
                                                    </span>
                                                    {cleanPhone && (
                                                        <a
                                                            href={getTrackingWhatsAppUrl(order)}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            onClick={() => {
                                                                fetch(`/api/admin/orders/${order.id}/tracking-notify`, { method: "POST" }).catch(() => {});
                                                            }}
                                                            className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded-md text-[11px] font-bold shadow-2xs"
                                                        >
                                                            <MessageCircle className="w-3 h-3" />
                                                            <span>ট্র্যাকিং পাঠান</span>
                                                        </a>
                                                    )}
                                                    <a
                                                        href={`https://steadfast.com.bd/t/${order.trackingNumber}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-1.5 rounded-md bg-blue-50 text-blue-600 border border-blue-200"
                                                        title="Steadfast-এ ট্র্যাক করুন"
                                                    >
                                                        <ExternalLink className="w-3.5 h-3.5" />
                                                    </a>
                                                    <button
                                                        onClick={() => handleSyncSingle(order.id)}
                                                        disabled={Boolean(isLoadingRow)}
                                                        className="p-1.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200"
                                                        title="Sync"
                                                    >
                                                        <RefreshCw className={`w-3.5 h-3.5 ${isLoadingRow === 'syncing' ? 'animate-spin text-emerald-600' : ''}`} />
                                                    </button>
                                                </div>
                                            ) : (
                                                order.status !== "CANCELLED" ? (
                                                    <button
                                                        onClick={() => handleDispatchSingle(order.id, order.orderNumber)}
                                                        disabled={Boolean(isLoadingRow)}
                                                        className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs font-bold"
                                                    >
                                                        {isLoadingRow === 'dispatching' ? (
                                                            <><Loader2 className="w-3.5 h-3.5 animate-spin" /> বুকিং হচ্ছে...</>
                                                        ) : (
                                                            <><Truck className="w-3.5 h-3.5" /> Steadfast বুকিং</>
                                                        )}
                                                    </button>
                                                ) : <span />
                                            )}

                                            <div className="flex items-center gap-1.5 ml-auto">
                                                {order.status === "DELIVERED" && cleanPhone && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSendReviewRequest(order)}
                                                        disabled={Boolean(isLoadingRow)}
                                                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                                                            order.reviewRequestedAt
                                                                ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                                                                : "bg-amber-500 hover:bg-amber-600 text-white border-amber-500 shadow-2xs"
                                                        } disabled:opacity-50`}
                                                        title={order.reviewRequestedAt ? "আবার রিভিউ মেসেজ পাঠান" : "কাস্টমারকে রিভিউ মেসেজ পাঠান"}
                                                    >
                                                        {isLoadingRow === 'reviewing' ? (
                                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                        ) : (
                                                            <Star className={`w-3.5 h-3.5 ${order.reviewRequestedAt ? "fill-amber-500 text-amber-500" : "fill-white"}`} />
                                                        )}
                                                        <span>{order.reviewRequestedAt ? "রিভিউ চাওয়া হয়েছে" : "রিভিউ মেসেজ"}</span>
                                                    </button>
                                                )}
                                                <Link
                                                    href={`/admin/orders/${order.id}`}
                                                    className="inline-flex items-center gap-1 bg-white border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-2xs"
                                                >
                                                    <Eye className="w-3.5 h-3.5" /> View
                                                </Link>
                                                <button
                                                    onClick={() => handleDeleteSingle(order.id, order.orderNumber)}
                                                    disabled={isLoadingRow === 'deleting'}
                                                    className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                                    title="Delete"
                                                >
                                                    {isLoadingRow === 'deleting' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Desktop Table View */}
                        <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-200/80 uppercase tracking-wider text-[11px]">
                                <tr>
                                    <th className="px-4 py-3 w-10 text-center">
                                        <input
                                            type="checkbox"
                                            checked={orders.length > 0 && selectedOrderIds.length === orders.length}
                                            onChange={handleToggleSelectAll}
                                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                        />
                                    </th>
                                    <th className="px-4 py-3">অর্ডার #</th>
                                    <th className="px-5 py-3">গ্রাহক ও ট্রাস্ট স্কোর</th>
                                    <th className="px-4 py-3">তারিখ</th>
                                    <th className="px-4 py-3">স্ট্যাটাস</th>
                                    <th className="px-4 py-3">Steadfast কুরিয়ার</th>
                                    <th className="px-4 py-3">পেমেন্ট</th>
                                    <th className="px-4 py-3 text-right">মোট টাকা</th>
                                    <th className="px-5 py-3 text-right">অ্যাকশন</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {orders.map(order => {
                                    const isRowSelected = selectedOrderIds.includes(order.id);
                                    const isDispatched = Boolean(order.trackingNumber);
                                    const isLoadingRow = rowLoading[order.id];
                                    const cleanPhone = formatCleanPhone(order.phone);

                                    return (
                                        <tr key={order.id} className={`hover:bg-slate-50/80 transition ${isRowSelected ? "bg-emerald-50/40" : ""}`}>
                                            <td className="px-4 py-3 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={isRowSelected}
                                                    onChange={() => handleToggleSelectRow(order.id)}
                                                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                                />
                                            </td>

                                            {/* Order Number */}
                                            <td className="px-4 py-3 font-semibold">
                                                <Link href={`/admin/orders/${order.id}`} className="text-emerald-700 hover:text-emerald-900 hover:underline font-mono">
                                                    {order.orderNumber}
                                                </Link>
                                            </td>

                                            {/* Customer Info & Trust Score + Quick Contact & Copy */}
                                            <td className="px-5 py-3">
                                                <div className="font-semibold text-slate-900">{order.customerName}</div>
                                                
                                                {/* Phone & 1-Click WhatsApp / Call / Copy */}
                                                <div className="flex items-center gap-2 mt-0.5 mb-1.5 flex-wrap">
                                                    <a 
                                                        href={`tel:${order.phone}`}
                                                        className="text-[11px] text-slate-600 hover:text-blue-600 hover:underline font-mono inline-flex items-center gap-0.5"
                                                        title="সরাসরি কল দিন (Click to Call)"
                                                    >
                                                        {order.phone}
                                                    </a>
                                                    <div className="flex items-center gap-1">
                                                        {cleanPhone && (
                                                            <>
                                                                <a
                                                                    href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`হ্যালো ${order.customerName || ''}, Pashora Shop থেকে আপনার অর্ডার #${order.orderNumber} এর কনফার্মেশনের জন্য যোগাযোগ করছি।`)}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="text-emerald-600 hover:text-emerald-800 p-1 rounded hover:bg-emerald-50 transition"
                                                                    title="WhatsApp-এ মেসেজ দিন"
                                                                >
                                                                    <MessageCircle className="w-3.5 h-3.5" />
                                                                </a>
                                                                <a
                                                                    href={`tel:${order.phone}`}
                                                                    className="text-blue-600 hover:text-blue-800 p-1 rounded hover:bg-blue-50 transition"
                                                                    title="সরাসরি কল দিন"
                                                                >
                                                                    <Phone className="w-3.5 h-3.5" />
                                                                </a>
                                                            </>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleCopyRowCustomerDetails(order);
                                                            }}
                                                            className="text-slate-400 hover:text-slate-800 p-1 rounded hover:bg-slate-100 transition"
                                                            title="কাস্টমার তথ্য কপি করুন (নাম, ফোন, ঠিকানা)"
                                                        >
                                                            {copiedOrderId === order.id ? (
                                                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                                            ) : (
                                                                <Copy className="w-3.5 h-3.5" />
                                                            )}
                                                        </button>
                                                    </div>
                                                </div>

                                                <CustomerTrustBadge score={order.customerScore} isAbnormal={order.isAbnormal} />
                                                <CourierHistoryBadge
                                                    order={order}
                                                    isChecking={isLoadingRow === 'fraud'}
                                                    onCheck={handleCheckCourierHistory}
                                                />
                                            </td>

                                            {/* Date */}
                                            <td className="px-4 py-3 text-slate-500 tabular-nums">
                                                {new Date(order.createdAt).toLocaleDateString()}
                                            </td>

                                            {/* Status Badge */}
                                            <td className="px-4 py-3">
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusColors[order.status] || "bg-slate-100 text-slate-700"}`}>
                                                    {order.status}
                                                </span>
                                            </td>

                                            {/* Steadfast Courier Control */}
                                            <td className="px-4 py-3">
                                                {isDispatched ? (
                                                    <div className="space-y-1">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                                                {order.trackingNumber}
                                                            </span>
                                                            <a
                                                                href={`https://steadfast.com.bd/t/${order.trackingNumber}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-slate-400 hover:text-emerald-700 transition"
                                                                title="Steadfast-এ ট্র্যাক করুন"
                                                            >
                                                                <ExternalLink className="w-3.5 h-3.5" />
                                                            </a>
                                                            <button
                                                                onClick={() => handleSyncSingle(order.id)}
                                                                disabled={Boolean(isLoadingRow)}
                                                                className="text-slate-400 hover:text-emerald-700 transition p-0.5"
                                                                title="Steadfast স্ট্যাটাস সিঙ্ক করুন"
                                                            >
                                                                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingRow === 'syncing' ? 'animate-spin text-emerald-600' : ''}`} />
                                                            </button>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 pt-0.5">
                                                            {cleanPhone && (
                                                                <a
                                                                    href={getTrackingWhatsAppUrl(order)}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    onClick={() => {
                                                                        fetch(`/api/admin/orders/${order.id}/tracking-notify`, { method: "POST" }).catch(() => {});
                                                                    }}
                                                                    className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 rounded text-[10px] font-bold transition shadow-2xs"
                                                                    title="কাস্টমারকে সরাসরি Steadfast ট্র্যাকিং লিংক WhatsApp-এ পাঠান"
                                                                >
                                                                    <MessageCircle className="w-3 h-3" />
                                                                    <span>ট্র্যাকিং পাঠান</span>
                                                                </a>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    navigator.clipboard.writeText(buildTrackingMessage(order));
                                                                    toast.success("Steadfast ট্র্যাকিং মেসেজ কপি হয়েছে!");
                                                                }}
                                                                className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 px-1.5 py-1 rounded text-[10px] font-semibold transition"
                                                                title="ট্র্যাকিং মেসেজ কপি করুন"
                                                            >
                                                                <Copy className="w-3 h-3" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    order.status !== "CANCELLED" && (
                                                        <button
                                                            onClick={() => handleDispatchSingle(order.id, order.orderNumber)}
                                                            disabled={Boolean(isLoadingRow)}
                                                            className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-md text-xs font-semibold transition active:scale-95"
                                                        >
                                                            {isLoadingRow === 'dispatching' ? (
                                                                <>
                                                                    <Loader2 className="w-3 h-3 animate-spin" /> বুকিং হচ্ছে...
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Truck className="w-3.5 h-3.5" /> Steadfast বুকিং
                                                                </>
                                                            )}
                                                        </button>
                                                    )
                                                )}
                                            </td>

                                            {/* Payment */}
                                            <td className="px-4 py-3">
                                                <div className="text-xs font-semibold text-slate-800">{order.paymentMethod}</div>
                                                <span className={`text-[10px] font-bold ${
                                                    order.paymentStatus === "PAID" ? "text-emerald-600" : "text-amber-600"
                                                }`}>
                                                    {order.paymentStatus}
                                                </span>
                                            </td>

                                            {/* Total */}
                                            <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">
                                                ৳ {Number(order.total || 0).toLocaleString()}
                                            </td>

                                            {/* Actions */}
                                            <td className="px-5 py-3 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {order.status === "DELIVERED" && cleanPhone && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleSendReviewRequest(order)}
                                                                disabled={Boolean(isLoadingRow)}
                                                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                                                                    order.reviewRequestedAt
                                                                        ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                                                                        : "bg-amber-500 hover:bg-amber-600 text-white border-amber-500 shadow-2xs"
                                                                } disabled:opacity-50`}
                                                                title={order.reviewRequestedAt ? "আবার রিভিউ মেসেজ পাঠান" : "১ ক্লিকে কাস্টমারকে রিভিউ মেসেজ পাঠান"}
                                                            >
                                                                {isLoadingRow === 'reviewing' ? (
                                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                ) : (
                                                                    <Star className={`w-3.5 h-3.5 ${order.reviewRequestedAt ? "fill-amber-500 text-amber-500" : "fill-white"}`} />
                                                                )}
                                                                <span>{order.reviewRequestedAt ? "রিভিউ চাওয়া হয়েছে" : "রিভিউ মেসেজ"}</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    navigator.clipboard.writeText(buildReviewRequestMessage(order));
                                                                    toast.success("রিভিউ মেসেজ কপি হয়েছে!");
                                                                }}
                                                                className="inline-flex items-center p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-amber-700 hover:bg-amber-50 hover:border-amber-200 transition text-xs"
                                                                title="রিভিউ মেসেজ কপি করুন"
                                                            >
                                                                <Copy className="w-3.5 h-3.5" />
                                                            </button>
                                                        </>
                                                    )}
                                                    <Link
                                                        href={`/admin/orders/${order.id}`}
                                                        className="inline-flex items-center gap-1 bg-white border border-slate-200 text-slate-700 hover:text-slate-900 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 transition text-xs font-medium shadow-2xs"
                                                        title="বিস্তারিত দেখুন"
                                                    >
                                                        <Eye className="w-3.5 h-3.5" />
                                                        View
                                                    </Link>
                                                    <button
                                                        onClick={() => handleDeleteSingle(order.id, order.orderNumber)}
                                                        disabled={isLoadingRow === 'deleting'}
                                                        className="inline-flex items-center p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition text-xs disabled:opacity-50"
                                                        title="অর্ডার ডিলিট করুন"
                                                    >
                                                        {isLoadingRow === 'deleting' ? (
                                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                        ) : (
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                        </div>
                        </>
                    )}
                </div>

                {/* Pagination */}
                {pagination.pages > 1 && (
                    <div className="p-3.5 border-t border-slate-100 flex justify-center items-center gap-1.5 bg-slate-50/50">
                        <button
                            disabled={page <= 1}
                            onClick={() => updatePage(page - 1)}
                            className="w-8 h-8 flex items-center justify-center border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-white transition bg-white shadow-2xs"
                        >
                            <ChevronLeft className="w-4 h-4 text-slate-600" />
                        </button>
                        <div className="flex items-center gap-1">
                            {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                                <button
                                    key={p}
                                    onClick={() => updatePage(p)}
                                    className={`w-8 h-8 rounded-lg text-xs font-semibold transition ${
                                        p === page 
                                            ? "bg-emerald-600 text-white shadow-xs" 
                                            : "border border-slate-200 hover:bg-white text-slate-600 bg-white"
                                    }`}
                                >
                                    {p}
                                </button>
                            ))}
                        </div>
                        <button
                            disabled={page >= pagination.pages}
                            onClick={() => updatePage(page + 1)}
                            className="w-8 h-8 flex items-center justify-center border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-white transition bg-white shadow-2xs"
                        >
                            <ChevronRight className="w-4 h-4 text-slate-600" />
                        </button>
                    </div>
                )}
            </div>
        </AdminShell>
    );
}

export default function AdminOrdersPage() {
    return (
        <Suspense fallback={<div className="p-12 text-center text-slate-400 text-xs">অর্ডার তালিকা প্রস্তুত করা হচ্ছে...</div>}>
            <AdminOrdersContent />
        </Suspense>
    );
}

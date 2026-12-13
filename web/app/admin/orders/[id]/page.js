"use client";

import { useState, useEffect } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { 
    ArrowLeft, Package, User, MapPin, Truck, CreditCard, Clock, 
    MessageSquare, Loader2, Save, RefreshCw, ExternalLink, ShieldAlert, 
    ShieldCheck, Star, AlertTriangle, Ban, CheckCircle, Trash2,
    Phone, MessageCircle, Copy, Check, Edit3, X
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/utils";
import { buildTrackingMessage, getTrackingWhatsAppUrl } from "@/lib/tracking-message";
import { buildReviewRequestMessage, REVIEW_HISTORY_NOTE_PREFIX } from "@/lib/review-message";

const statusOptions = [
    "PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"
];

export default function OrderDetailsPage({ params }) {
    const { id } = params;
    const router = useRouter();

    const [order, setOrder] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [statusLoading, setStatusLoading] = useState(false);
    const [note, setNote] = useState("");
    const [noteLoading, setNoteLoading] = useState(false);
    const [dispatchLoading, setDispatchLoading] = useState(false);
    const [syncLoading, setSyncLoading] = useState(false);
    const [reviewRequestLoading, setReviewRequestLoading] = useState(false);
    const [blacklistLoading, setBlacklistLoading] = useState(false);
    const [fraudCheckLoading, setFraudCheckLoading] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [isEditCustomerModalOpen, setIsEditCustomerModalOpen] = useState(false);
    const [editForm, setEditForm] = useState({
        customerName: "",
        phone: "",
        address: "",
        city: "",
        deliveryArea: "INSIDE_DHAKA"
    });
    const [editLoading, setEditLoading] = useState(false);
    const [copied, setCopied] = useState(false);

    const formatCleanPhone = (raw) => {
        const digits = String(raw || "").replace(/\D/g, "");
        if (!digits) return null;
        if (digits.startsWith("01")) return `88${digits}`;
        if (digits.startsWith("1")) return `880${digits}`;
        if (digits.startsWith("8801")) return digits;
        return digits;
    };

    const handleCopyCustomerDetails = async () => {
        if (!order) return;
        const textToCopy = `নাম: ${order.customerName || "N/A"}\nফোন: ${order.phone || "N/A"}\nঠিকানা: ${order.address || "N/A"}${order.city ? `, ${order.city}` : ""}\nঅর্ডার: #${order.orderNumber}\nমোট বিল: ৳${order.total || 0} (${order.paymentMethod || "COD"})`;
        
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
            setCopied(true);
            toast.success("কাস্টমার তথ্য কপি হয়েছে!");
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            toast.error("তথ্য কপি করতে সমস্যা হয়েছে");
        }
    };

    const handleOpenEditModal = () => {
        if (!order) return;
        setEditForm({
            customerName: order.customerName || "",
            phone: order.phone || "",
            address: order.address || "",
            city: order.city || "",
            deliveryArea: order.deliveryArea || "INSIDE_DHAKA"
        });
        setIsEditCustomerModalOpen(true);
    };

    const handleSaveCustomerInfo = async (e) => {
        e.preventDefault();
        if (!editForm.customerName.trim()) {
            toast.error("কাস্টমারের নাম লিখুন");
            return;
        }
        if (!editForm.phone.trim()) {
            toast.error("ফোন নম্বর লিখুন");
            return;
        }
        if (!editForm.address.trim()) {
            toast.error("ডেলিভারি ঠিকানা লিখুন");
            return;
        }

        setEditLoading(true);
        try {
            const res = await fetch(`/api/admin/orders/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(editForm)
            });
            const data = await res.json();
            if (data.ok) {
                toast.success("কাস্টমার তথ্য সফলভাবে আপডেট হয়েছে!");
                setOrder(prev => ({
                    ...prev,
                    customerName: editForm.customerName.trim(),
                    phone: editForm.phone.trim(),
                    address: editForm.address.trim(),
                    city: editForm.city.trim(),
                    deliveryArea: editForm.deliveryArea
                }));
                setIsEditCustomerModalOpen(false);
            } else {
                toast.error(data.message || "আপডেট করা যায়নি");
            }
        } catch (err) {
            toast.error("নেটওয়ার্ক সমস্যার কারণে আপডেট ব্যর্থ হয়েছে");
        } finally {
            setEditLoading(false);
        }
    };

    useEffect(() => {
        fetchOrder();
    }, [id]);

    const fetchOrder = async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`/api/admin/orders/${id}`);
            const data = await res.json();
            if (data.ok) {
                setOrder(data.data);
            } else {
                toast.error(data.message);
                router.push("/admin/orders");
            }
        } catch (error) {
            toast.error("Failed to load order");
        } finally {
            setIsLoading(false);
        }
    };

    const handleSteadfastDispatch = async () => {
        if (!confirm("Are you sure you want to book/dispatch this order with Steadfast Courier?")) return;
        setDispatchLoading(true);
        try {
            const res = await fetch(`/api/admin/orders/${id}/steadfast`, {
                method: "POST"
            });
            const data = await res.json();
            if (data.ok) {
                toast.success(data.message || `Order booked with Steadfast! Tracking: ${data.trackingCode || ""}`);
                fetchOrder();
            } else {
                if (data.message && (data.message.includes("Shipping settings") || data.message.includes("not configured"))) {
                    toast.error(data.message, {
                        action: {
                            label: "Configure",
                            onClick: () => router.push("/admin/shipping")
                        }
                    });
                } else {
                    toast.error(data.message || "Failed to book with Steadfast");
                }
            }
        } catch (error) {
            toast.error("An error occurred during dispatch");
        } finally {
            setDispatchLoading(false);
        }
    };

    const handleSteadfastSync = async () => {
        setSyncLoading(true);
        try {
            const res = await fetch(`/api/admin/orders/${id}/steadfast/sync`, {
                method: "POST"
            });
            const data = await res.json();
            if (data.ok) {
                toast.success(data.message || "Status synced with Steadfast!");
                fetchOrder();
            } else {
                toast.error(data.message || "Failed to sync status");
            }
        } catch (error) {
            toast.error("Network error during status sync");
        } finally {
            setSyncLoading(false);
        }
    };

    const handleSendReviewRequest = async () => {
        setReviewRequestLoading(true);
        try {
            const res = await fetch(`/api/admin/orders/${id}/review-request`, {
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
            fetchOrder();
        } catch {
            toast.error("নেটওয়ার্ক ত্রুটি");
        } finally {
            setReviewRequestLoading(false);
        }
    };

    
    const handleRefreshSteadfastFraud = async () => {
        if (!order?.phone) return;
        setFraudCheckLoading(true);
        try {
            const res = await fetch(`/api/admin/steadfast/fraud-check?phone=${encodeURIComponent(order.phone)}&orderId=${order.id}&force=true`);
            const data = await res.json();
            if (data.ok) {
                toast.success("Steadfast লাইভ ফ্রড ডেটা আপডেট হয়েছে");
                setOrder(prev => ({ ...prev, steadfastFraud: data }));
            } else {
                toast.error(data.message || "Steadfast থেকে ডেটা পাওয়া যায়নি");
                if (data.isRateLimited) {
                    setOrder(prev => ({ ...prev, steadfastFraud: data }));
                }
            }
        } catch {
            toast.error("Steadfast চেক করতে সমস্যা হয়েছে");
        } finally {
            setFraudCheckLoading(false);
        }
    };

    const handleToggleBlacklist = async () => {
        if (!order?.phone) return;
        const isCurrentlyBlocked = order.customerScore?.isBlacklisted;
        const confirmMsg = isCurrentlyBlocked
            ? `Remove ${order.phone} from the Blacklist?`
            : `Add ${order.phone} to Blacklist? This will flag future orders as fraud.`;

        if (!confirm(confirmMsg)) return;

        setBlacklistLoading(true);
        try {
            const res = await fetch("/api/admin/blacklist/toggle", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    phone: order.phone,
                    reason: `Marked from Order #${order.orderNumber}`
                })
            });
            const data = await res.json();
            if (data.ok) {
                toast.success(data.message);
                fetchOrder();
            } else {
                toast.error(data.message || "Blacklist action failed");
            }
        } catch {
            toast.error("Network error during blacklist action");
        } finally {
            setBlacklistLoading(false);
        }
    };

    const handleStatusUpdate = async (newStatus) => {
        if (!confirm(`Change order status to ${newStatus}?`)) return;
        setStatusLoading(true);
        try {
            const res = await fetch(`/api/admin/orders/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: newStatus }),
            });
            const data = await res.json();
            if (data.ok) {
                toast.success(`Status updated to ${newStatus}`);
                fetchOrder();
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            toast.error("Failed to update status");
        } finally {
            setStatusLoading(false);
        }
    };

    const handleAddNote = async (e) => {
        e.preventDefault();
        if (!note.trim()) return;
        setNoteLoading(true);
        try {
            const res = await fetch(`/api/admin/orders/${id}/timeline`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ note }),
            });
            const data = await res.json();
            if (data.ok) {
                toast.success("Note added");
                setNote("");
                fetchOrder();
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            toast.error("Failed to add note");
        } finally {
            setNoteLoading(false);
        }
    };

    const handleDeleteOrder = async () => {
        if (!confirm(`আপনি কি নিশ্চিতভাবে এই অর্ডারটি (#${order?.orderNumber}) স্থায়ীভাবে ডিলিট করতে চান? এটি চিরতরে মুছে যাবে।`)) return;

        setDeleteLoading(true);
        try {
            const res = await fetch(`/api/admin/orders/${id}`, {
                method: "DELETE"
            });
            const data = await res.json();
            if (data.ok) {
                toast.success(data.message || `অর্ডার #${order?.orderNumber} সফলভাবে ডিলিট করা হয়েছে!`);
                router.push("/admin/orders");
            } else {
                toast.error(data.message || "অর্ডার ডিলিট করতে ব্যর্থ হয়েছে");
                setDeleteLoading(false);
            }
        } catch {
            toast.error("Network error during order deletion");
            setDeleteLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'PENDING': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'CONFIRMED': return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'PACKED': return 'bg-purple-100 text-purple-800 border-purple-200';
            case 'SHIPPED': return 'bg-indigo-100 text-indigo-800 border-indigo-200';
            case 'DELIVERED': return 'bg-green-100 text-green-800 border-green-200';
            case 'CANCELLED': return 'bg-red-100 text-red-800 border-red-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    if (isLoading) {
        return (
            <AdminShell title="Loading...">
                <div className="flex justify-center py-20">
                    <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
                </div>
            </AdminShell>
        );
    }

    if (!order) return null;

    const score = order.customerScore;
    const cleanPhone = formatCleanPhone(order.phone);

    return (
        <AdminShell title={`Order #${order.orderNumber}`}>
            <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                    <Link href="/admin/orders" className="text-gray-500 hover:text-gray-900 flex items-center gap-1 text-sm font-medium">
                        <ArrowLeft className="w-4 h-4" /> Back to Orders
                    </Link>
                    <button
                        onClick={handleDeleteOrder}
                        disabled={deleteLoading}
                        className="inline-flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition shadow-sm disabled:opacity-50"
                        title="অর্ডার ডিলিট করুন"
                    >
                        {deleteLoading ? (
                            <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" /> ডিলিট হচ্ছে...
                            </>
                        ) : (
                            <>
                                <Trash2 className="w-3.5 h-3.5" /> Delete Order
                            </>
                        )}
                    </button>
                </div>

                {/* Delivered Order 1-Click Review Request Banner */}
                {order.status === "DELIVERED" && (() => {
                    const lastReviewRequest = order.history?.find((h) =>
                        h?.note?.startsWith(REVIEW_HISTORY_NOTE_PREFIX)
                    );
                    return (
                        <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-amber-50 via-orange-50 to-yellow-50 border-2 border-amber-300 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                                    <Star className="w-5 h-5 fill-white" />
                                </div>
                                <div>
                                    <h4 className="font-extrabold text-sm text-slate-900 flex flex-wrap items-center gap-2">
                                        <span>ডেলিভারি সম্পন্ন — কাস্টমারের রিভিউ নিন</span>
                                        {lastReviewRequest && (
                                            <span className="text-[11px] bg-white text-amber-800 px-2 py-0.5 rounded-full border border-amber-300 font-bold">
                                                রিভিউ চাওয়া হয়েছে ({new Date(lastReviewRequest.createdAt).toLocaleDateString()})
                                            </span>
                                        )}
                                    </h4>
                                    <p className="text-xs text-slate-600 mt-0.5">
                                        ১ ক্লিকে কাস্টমারকে WhatsApp-এ প্রোডাক্টের রিভিউ ও মতামত চেয়ে মেসেজ পাঠান।
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                <button
                                    type="button"
                                    onClick={handleSendReviewRequest}
                                    disabled={reviewRequestLoading || !formatCleanPhone(order.phone)}
                                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white text-xs px-4 py-2.5 rounded-lg font-bold shadow-sm transition hover:scale-105 active:scale-95 disabled:opacity-50"
                                    title="১ ক্লিকে কাস্টমারকে রিভিউ মেসেজ পাঠান"
                                >
                                    {reviewRequestLoading ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <MessageCircle className="w-4 h-4 fill-white" />
                                    )}
                                    <span>{lastReviewRequest ? "আবার রিভিউ মেসেজ পাঠান" : "১ ক্লিকে রিভিউ মেসেজ পাঠান"}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const msg = buildReviewRequestMessage(order);
                                        navigator.clipboard.writeText(msg);
                                        toast.success("রিভিউ মেসেজ কপি হয়েছে!");
                                    }}
                                    className="px-3 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold shadow-2xs transition"
                                    title="রিভিউ মেসেজ কপি করুন"
                                >
                                    <Copy className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    );
                })()}

                {/* Shipped / Steadfast Dispatch Alert Banner with 1-Click WhatsApp Tracking Link */}
                {Boolean(order.trackingNumber || order.status === "SHIPPED") && (
                    <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border-2 border-emerald-300 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                                <Truck className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                                    <span>অর্ডারটি কুরিয়ারে পাঠানো হয়েছে (Shipped)</span>
                                    {order.trackingNumber && (
                                        <span className="font-mono text-xs bg-white text-emerald-800 px-2 py-0.5 rounded border border-emerald-300 font-bold">
                                            {order.trackingNumber}
                                        </span>
                                    )}
                                </h4>
                                <p className="text-xs text-slate-600 mt-0.5">
                                    কাস্টমারকে সরাসরি Steadfast ট্র্যাকিং লিংকসহ WhatsApp মেসেজ পাঠাতে ডানের বাটনে ক্লিক করুন।
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <a
                                href={getTrackingWhatsAppUrl(order)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={async () => {
                                    try {
                                        await fetch(`/api/admin/orders/${id}/tracking-notify`, { method: "POST" });
                                        fetchOrder();
                                    } catch (_) {}
                                }}
                                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-4 py-2.5 rounded-lg font-bold shadow-sm transition hover:scale-105 active:scale-95"
                                title="কাস্টমারকে Steadfast ট্র্যাকিং লিংক WhatsApp-এ পাঠান"
                            >
                                <MessageCircle className="w-4 h-4 fill-white" />
                                <span>Steadfast ট্র্যাকিং লিংক পাঠান</span>
                            </a>
                            <button
                                type="button"
                                onClick={() => {
                                    const msg = buildTrackingMessage(order);
                                    navigator.clipboard.writeText(msg);
                                    toast.success("Steadfast ট্র্যাকিং মেসেজ কপি হয়েছে!");
                                }}
                                className="px-3 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold shadow-2xs transition"
                                title="ট্র্যাকিং মেসেজ কপি করুন"
                            >
                                <Copy className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left & Center: Details */}
                    <div className="lg:col-span-2 space-y-6">

                        {/* Customer Fraud & Trust Assessment Card */}
                        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                            <div className="px-6 py-4 border-b bg-gray-50 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <ShieldCheck className="w-5 h-5 text-indigo-600" />
                                    <h3 className="font-bold text-gray-800">কাস্টমার ভেরিফিকেশন ও ট্রাস্ট রেটিং (Fraud Detection)</h3>
                                </div>
                                {score && (
                                    <div className="flex items-center gap-1">
                                        {[1, 2, 3, 4, 5].map((s) => (
                                            <Star
                                                key={s}
                                                className={`w-4 h-4 ${
                                                    s <= (score.stars || 0)
                                                        ? "text-amber-400 fill-amber-400"
                                                        : "text-gray-200"
                                                }`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="p-6">
                                {score ? (
                                    <div className="space-y-4">
                                        {/* Status Alert Banner */}
                                        <div className={`p-4 rounded-xl border flex items-start gap-3 ${
                                            score.isBlacklisted
                                                ? "bg-red-50 border-red-200 text-red-900"
                                                : score.riskLevel === "HIGH_RISK"
                                                ? "bg-amber-50 border-amber-200 text-amber-900"
                                                : score.riskLevel === "VIP" || score.riskLevel === "TRUSTED"
                                                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                                                : "bg-blue-50 border-blue-200 text-blue-900"
                                        }`}>
                                            {score.isBlacklisted || score.riskLevel === "HIGH_RISK" ? (
                                                <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                                            ) : (
                                                <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                                            )}
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between gap-2">
                                                    <h4 className="font-bold text-sm">{score.badgeText}</h4>
                                                    <span className="text-xs px-2 py-0.5 rounded font-mono font-semibold bg-white/80 border">
                                                        {score.phone}
                                                    </span>
                                                </div>
                                                <p className="text-xs mt-1 leading-relaxed opacity-90">
                                                    {score.recommendation}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Stats Grid */}
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                            <div className="bg-gray-50 rounded-lg p-3 border">
                                                <span className="text-xs text-gray-500 block">মোট অর্ডার</span>
                                                <span className="text-lg font-bold text-gray-900">{score.totalOrders}টি</span>
                                            </div>
                                            <div className="bg-emerald-50/60 rounded-lg p-3 border border-emerald-100">
                                                <span className="text-xs text-emerald-700 block">সফল ডেলিভারি</span>
                                                <span className="text-lg font-bold text-emerald-800">{score.deliveredOrders}টি</span>
                                            </div>
                                            <div className="bg-red-50/60 rounded-lg p-3 border border-red-100">
                                                <span className="text-xs text-red-700 block">বাতিল / রিটার্ন</span>
                                                <span className="text-lg font-bold text-red-800">{score.cancelledOrders}টি</span>
                                            </div>
                                            <div className="bg-blue-50/60 rounded-lg p-3 border border-blue-100">
                                                <span className="text-xs text-blue-700 block">সফল ডেলিভারি হার</span>
                                                <span className="text-lg font-bold text-blue-800">{score.successRate}%</span>
                                            </div>
                                        </div>

                                        {/* Quick Blacklist Action */}
                                        <div className="pt-2 flex justify-end">
                                            <button
                                                onClick={handleToggleBlacklist}
                                                disabled={blacklistLoading}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition border ${
                                                    score.isBlacklisted
                                                        ? "bg-gray-100 text-gray-700 hover:bg-gray-200 border-gray-300"
                                                        : "bg-red-50 text-red-700 hover:bg-red-100 border-red-200"
                                                }`}
                                            >
                                                {blacklistLoading ? (
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                ) : (
                                                    <Ban className="w-3.5 h-3.5" />
                                                )}
                                                {score.isBlacklisted ? "কাস্টমার আনব্লক করুন (Remove from Blacklist)" : "কাস্টমার ব্লক করুন (Add to Blacklist)"}
                                            </button>
                                        </div>

                                        {/* Steadfast Courier Live Fraud & Delivery Ratio Section */}
                                        <div className="mt-4 pt-4 border-t border-gray-100">
                                            <div className="flex items-center justify-between mb-3">
                                                <div className="flex items-center gap-2">
                                                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
                                                        ST
                                                    </span>
                                                    <div>
                                                        <h5 className="font-bold text-xs text-gray-900 flex items-center gap-1.5">
                                                            Steadfast কুরিয়ার লাইভ হিস্টোরি ও ফ্রড চেক
                                                            <span className="text-[10px] font-normal text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                                                অফিসিয়াল API
                                                            </span>
                                                            {order.steadfastFraud?.isCached && (
                                                                <span className="text-[10px] font-normal text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded" title="পূর্বের সেভ করা ডেটা">
                                                                    সংরক্ষিত
                                                                </span>
                                                            )}
                                                        </h5>
                                                        <p className="text-[11px] text-gray-500">
                                                            পুরো বাংলাদেশে Steadfast দিয়ে এই নম্বরের মোট ডেলিভারি ও রিটার্ন রেকর্ড
                                                        </p>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={handleRefreshSteadfastFraud}
                                                    disabled={fraudCheckLoading}
                                                    className="text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-50 hover:bg-indigo-100 transition border border-indigo-200"
                                                    title="Steadfast API থেকে লাইভ ডেটা রিফ্রেশ করুন"
                                                >
                                                    <RefreshCw className={`w-3 h-3 ${fraudCheckLoading ? "animate-spin" : ""}`} />
                                                    {fraudCheckLoading ? "চেক হচ্ছে..." : "লাইভ চেক"}
                                                </button>
                                            </div>

                                            {order.steadfastFraud?.rateLimitWarning && (
                                                <div className="bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1.5 rounded-lg text-xs font-medium">
                                                    ⚠️ {order.steadfastFraud.rateLimitWarning}
                                                </div>
                                            )}

                                            {order.steadfastFraud?.ok ? (
                                                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-3">
                                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                                        <div className="bg-white p-2.5 rounded-lg border shadow-xs">
                                                            <span className="text-[11px] text-gray-500 block">প্রোডাক্ট নিয়েছে (ডেলিভারি)</span>
                                                            <div className="flex items-baseline gap-1 mt-0.5">
                                                                <span className={`text-lg font-black ${
                                                                    (order.steadfastFraud.deliveryRatio ?? 0) >= 80 ? "text-emerald-600" :
                                                                    (order.steadfastFraud.deliveryRatio ?? 0) >= 50 ? "text-amber-600" : "text-rose-600"
                                                                }`}>
                                                                    {order.steadfastFraud.deliveryRatio !== null ? `${order.steadfastFraud.deliveryRatio}%` : "N/A"}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <div className="bg-white p-2.5 rounded-lg border shadow-xs">
                                                            <span className="text-[11px] text-gray-500 block">প্রোডাক্ট নেয়নি (রিটার্ন)</span>
                                                            <div className="flex items-baseline gap-1 mt-0.5">
                                                                <span className={`text-lg font-black ${
                                                                    (order.steadfastFraud.returnRatio ?? 0) > 40 ? "text-rose-600" :
                                                                    (order.steadfastFraud.returnRatio ?? 0) > 15 ? "text-amber-600" : "text-emerald-600"
                                                                }`}>
                                                                    {order.steadfastFraud.returnRatio !== null ? `${order.steadfastFraud.returnRatio}%` : "0%"}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <div className="bg-white p-2.5 rounded-lg border shadow-xs">
                                                            <span className="text-[11px] text-gray-500 block">অন্যান্য মার্চেন্ট রিপোর্ট</span>
                                                            <div className="flex items-baseline gap-1 mt-0.5">
                                                                <span className={`text-lg font-black ${
                                                                    order.steadfastFraud.totalReports > 0 ? "text-rose-600" : "text-emerald-600"
                                                                }`}>
                                                                    {order.steadfastFraud.totalReports}টি
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <div className="bg-white p-2.5 rounded-lg border shadow-xs">
                                                            <span className="text-[11px] text-gray-500 block">মোট কুরিয়ার পার্সেল</span>
                                                            <div className="flex items-baseline gap-1 mt-0.5">
                                                                <span className="text-lg font-black text-gray-800">
                                                                    {order.steadfastFraud.volumeRange || "N/A"}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Delivery Progress Bar */}
                                                    {order.steadfastFraud.deliveryRatio !== null && (
                                                        <div>
                                                            <div className="flex justify-between text-[11px] font-medium text-gray-600 mb-1">
                                                                <span>প্রোডাক্ট নিয়েছে (ডেলিভারি): {order.steadfastFraud.deliveryRatio}%</span>
                                                                <span>প্রোডাক্ট নেয়নি (রিটার্ন/ক্যানসেল): {order.steadfastFraud.returnRatio}%</span>
                                                            </div>
                                                            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden flex">
                                                                <div 
                                                                    className="bg-emerald-500 h-full transition-all duration-500" 
                                                                    style={{ width: `${order.steadfastFraud.deliveryRatio}%` }}
                                                                />
                                                                <div 
                                                                    className="bg-rose-500 h-full transition-all duration-500" 
                                                                    style={{ width: `${order.steadfastFraud.returnRatio}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Fraud categories breakdown if any */}
                                                    {order.steadfastFraud.totalReports > 0 && Object.keys(order.steadfastFraud.fraudCategories || {}).length > 0 && (
                                                        <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
                                                            <span className="font-bold block mb-1">রিপোর্টের কারণসমূহ (মার্চেন্টদের অভিযোগ):</span>
                                                            <div className="flex flex-wrap gap-1.5">
                                                                {Object.entries(order.steadfastFraud.fraudCategories).map(([key, count]) => (
                                                                    <span key={key} className="px-2 py-0.5 bg-white border border-rose-200 rounded text-[11px] font-medium">
                                                                        {key.replace(/_/g, " ")}: {count} বার
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : order.steadfastFraud?.isRateLimited ? (
                                                <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-xs text-amber-800 flex items-center justify-between">
                                                    <span>⚠️ {order.steadfastFraud.message}</span>
                                                    <button
                                                        onClick={handleRefreshSteadfastFraud}
                                                        disabled={fraudCheckLoading}
                                                        className="text-amber-800 hover:underline font-semibold ml-2 whitespace-nowrap"
                                                    >
                                                        পুনরায় চেক
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="bg-gray-50 p-3 rounded-lg border text-xs text-gray-500 flex items-center justify-between">
                                                    <span>Steadfast API থেকে কুরিয়ার হিস্টোরি ডেটা সরাসরি দেখা যাবে।</span>
                                                    <button
                                                        onClick={handleRefreshSteadfastFraud}
                                                        disabled={fraudCheckLoading}
                                                        className="text-indigo-600 hover:underline font-semibold"
                                                    >
                                                        এখনই চেক করুন
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-500">কোনো হিস্টোরি ডেটা লোড করা যায়নি।</p>
                                )}
                            </div>
                        </div>

                        {/* Order Items */}
                        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                            <div className="px-6 py-4 border-b bg-gray-50 flex items-center gap-2">
                                <Package className="w-4 h-4 text-gray-500" />
                                <h3 className="font-bold text-gray-800">Order Items</h3>
                            </div>
                            <div className="p-0 overflow-x-auto">
                                <table className="w-full text-sm text-left min-w-[480px]">
                                    <thead className="bg-gray-50/50 text-gray-500 font-medium border-b">
                                        <tr>
                                            <th className="px-6 py-3">Product</th>
                                            <th className="px-6 py-3 text-right">Unit Price</th>
                                            <th className="px-6 py-3 text-center">Qty</th>
                                            <th className="px-6 py-3 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {order.items.map(item => (
                                            <tr key={item.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 flex items-center gap-3">
                                                    <div className="w-12 h-12 bg-gray-100 rounded border overflow-hidden flex-shrink-0">
                                                        {item.product?.images && item.product.images[0] ? (
                                                            <img src={item.product.images[0]} alt="" className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full bg-gray-200" />
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-gray-900">{item.name}</p>
                                                        {item.variantId && <p className="text-xs text-gray-500">Variant: {item.variantId}</p>}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-right">{formatPrice(item.unitPrice)}</td>
                                                <td className="px-6 py-4 text-center">{item.quantity}</td>
                                                <td className="px-6 py-4 text-right font-medium">{formatPrice(item.total)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot className="bg-gray-50 border-t font-medium">
                                        <tr>
                                            <td colSpan="3" className="px-6 py-3 text-right">Subtotal</td>
                                            <td className="px-6 py-3 text-right">{formatPrice(order.subtotal)}</td>
                                        </tr>
                                        <tr>
                                            <td colSpan="3" className="px-6 py-3 text-right text-red-600">Discount {order.couponCode && `(${order.couponCode})`}</td>
                                            <td className="px-6 py-3 text-right text-red-600">-{formatPrice(order.discount)}</td>
                                        </tr>
                                        <tr>
                                            <td colSpan="3" className="px-6 py-3 text-right">Delivery Fee</td>
                                            <td className="px-6 py-3 text-right">{formatPrice(order.deliveryFee)}</td>
                                        </tr>
                                        <tr className="text-base border-t border-gray-200">
                                            <td colSpan="3" className="px-6 py-4 text-right font-bold">Total</td>
                                            <td className="px-6 py-4 text-right font-bold text-blue-600">{formatPrice(order.total)}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </div>

                        {/* Customer & Shipping Info */}
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Customer & Delivery Info</h4>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={handleCopyCustomerDetails}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition active:scale-95 shadow-2xs"
                                        title="কাস্টমার নাম, ফোন ও ঠিকানা এক ক্লিকে কপি করুন"
                                    >
                                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                                        {copied ? "কপি হয়েছে!" : "Copy Details"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleOpenEditModal}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold transition active:scale-95 shadow-2xs"
                                        title="কাস্টমারের নাম, ফোন বা ঠিকানা এডিট করুন"
                                    >
                                        <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                                        তথ্য পরিবর্তন (Edit)
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-white rounded-xl shadow-sm border p-6">
                                    <h3 className="font-bold text-gray-800 mb-4 flex items-center justify-between">
                                        <span className="flex items-center gap-2">
                                            <User className="w-4 h-4 text-gray-500" />
                                            Customer Info
                                        </span>
                                    </h3>
                                    <div className="space-y-3 text-sm">
                                        <div>
                                            <span className="text-gray-500 block text-xs">Name</span>
                                            <span className="font-semibold text-gray-900">{order.customerName}</span>
                                        </div>
                                        <div>
                                            <span className="text-gray-500 block text-xs mb-1">Phone & Contact</span>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <a 
                                                    href={`tel:${order.phone}`} 
                                                    className="font-mono text-gray-900 font-semibold hover:text-blue-600 hover:underline inline-flex items-center gap-1.5 bg-gray-50 hover:bg-blue-50 border px-2.5 py-1 rounded-lg text-xs transition"
                                                    title="সরাসরি কল দিন (Click to Call)"
                                                >
                                                    <Phone className="w-3.5 h-3.5 text-blue-600" />
                                                    {order.phone}
                                                </a>
                                                {cleanPhone && (
                                                    <a
                                                        href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`হ্যালো ${order.customerName || ''}, Pashora Shop থেকে আপনার অর্ডার #${order.orderNumber} এর ব্যাপারে যোগাযোগ করছি।`)}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold transition shadow-2xs"
                                                        title="WhatsApp-এ সরাসরি মেসেজ দিন"
                                                    >
                                                        <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                                                        WhatsApp
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                        <p><span className="text-gray-500 block text-xs">Email</span> {order.user?.email || "Guest Checkout"}</p>
                                        {order.customerNote && (
                                            <div className="mt-3 p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-900">
                                                <span className="font-bold block mb-1">Customer Note:</span>
                                                {order.customerNote}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="bg-white rounded-xl shadow-sm border p-6">
                                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                                        <MapPin className="w-4 h-4 text-gray-500" />
                                        Shipping Address
                                    </h3>
                                    <div className="space-y-1 text-sm">
                                        <p className="font-medium text-gray-900 leading-relaxed">{order.address}</p>
                                        {order.city && <p className="text-gray-600">{order.city}</p>}
                                        <p className="mt-2 text-xs text-gray-600 bg-gray-100 inline-block px-2.5 py-1 rounded font-medium">
                                            Area: {order.deliveryArea === "INSIDE_DHAKA" ? "Inside Dhaka (ঢাকা সিটি)" : order.deliveryArea === "OUTSIDE_DHAKA" ? "Outside Dhaka (ঢাকার বাইরে)" : (order.deliveryArea || "Not specified")}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right: Actions, Steadfast & History */}
                    <div className="space-y-6">
                        {/* Order Status Card */}
                        <div className="bg-white rounded-xl shadow-sm border p-6">
                            <h3 className="font-bold text-gray-800 mb-4">Order Status</h3>
                            <div className="mb-4">
                                <span className={`inline-block w-full text-center py-2.5 rounded-lg font-bold border ${getStatusColor(order.status)}`}>
                                    {order.status}
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                {statusOptions.map(s => (
                                    <button
                                        key={s}
                                        disabled={statusLoading || order.status === s}
                                        onClick={() => handleStatusUpdate(s)}
                                        className={`px-3 py-2 text-xs rounded border transition font-medium ${order.status === s
                                            ? "bg-gray-100 text-gray-400 cursor-not-allowed border-transparent"
                                            : "hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 bg-white"
                                            }`}
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>

                            <div className="mt-4 pt-4 border-t">
                                <button
                                    onClick={async () => {
                                        if (!confirm(`Mark this order as ${order.isAbnormal ? "NORMAL" : "ABNORMAL"}?`)) return;
                                        try {
                                            const res = await fetch(`/api/admin/orders/${order.id}/abnormal`, {
                                                method: "PATCH",
                                                headers: { "Content-Type": "application/json" },
                                                body: JSON.stringify({ isAbnormal: !order.isAbnormal }),
                                            });
                                            const data = await res.json();
                                            if (data.ok) {
                                                toast.success(order.isAbnormal ? "Marked as Normal" : "Marked as Abnormal");
                                                fetchOrder();
                                            }
                                        } catch (e) {
                                            toast.error("Action failed");
                                        }
                                    }}
                                    className={`w-full py-2 rounded-lg text-xs font-bold border transition ${order.isAbnormal
                                        ? "bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                                        : "bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
                                        }`}
                                >
                                    {order.isAbnormal ? "Move to Regular Orders" : "Mark as Abnormal Order"}
                                </button>
                            </div>
                        </div>

                        {/* Steadfast Courier Dispatch & Tracking Card */}
                        <div className="bg-white rounded-xl shadow-sm border p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                                    <Truck className="w-5 h-5 text-blue-600" />
                                    Steadfast Courier
                                </h3>
                                {order.trackingNumber && (
                                    <button
                                        onClick={handleSteadfastSync}
                                        disabled={syncLoading}
                                        className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 font-semibold disabled:opacity-50"
                                        title="Sync Live Status from Steadfast"
                                    >
                                        <RefreshCw className={`w-3.5 h-3.5 ${syncLoading ? "animate-spin" : ""}`} />
                                        Sync Status
                                    </button>
                                )}
                            </div>

                            {order.trackingNumber ? (
                                <div className="space-y-4">
                                    <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg space-y-2">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-gray-600">Courier Provider:</span>
                                            <span className="font-bold text-gray-900">{order.courierName || "Steadfast"}</span>
                                        </div>
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-gray-600">Tracking Code:</span>
                                            <span className="font-mono font-bold text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200">
                                                {order.trackingNumber}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex gap-2">
                                        <a
                                            href={`https://steadfast.com.bd/t/${order.trackingNumber}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs py-2.5 rounded-lg font-bold transition shadow-sm"
                                        >
                                            <ExternalLink className="w-3.5 h-3.5" /> Track on Steadfast
                                        </a>
                                        <button
                                            onClick={handleSteadfastSync}
                                            disabled={syncLoading}
                                            className="px-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
                                            title="Sync status"
                                        >
                                            <RefreshCw className={`w-3.5 h-3.5 ${syncLoading ? "animate-spin" : ""}`} />
                                        </button>
                                    </div>

                                    {/* Direct 1-Click Send Steadfast Tracking Link to Customer */}
                                    <div className="pt-3 border-t border-blue-100 space-y-2">
                                        <div className="flex items-center justify-between text-xs text-slate-600">
                                            <span className="font-bold text-gray-800">কাস্টমারকে ট্র্যাকিং পাঠানো:</span>
                                            <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                                Steadfast লিঙ্ক প্রস্তুত
                                            </span>
                                        </div>

                                        <div className="flex gap-2">
                                            <a
                                                href={getTrackingWhatsAppUrl(order)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                onClick={async () => {
                                                    try {
                                                        await fetch(`/api/admin/orders/${id}/tracking-notify`, { method: "POST" });
                                                        fetchOrder();
                                                    } catch (_) {}
                                                }}
                                                className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs py-2.5 rounded-lg font-bold transition shadow-sm hover:scale-[1.01] active:scale-[0.99]"
                                                title="কাস্টমারকে WhatsApp-এ সরাসরি Steadfast ট্র্যাকিং লিংক পাঠান"
                                            >
                                                <MessageCircle className="w-4 h-4 fill-white" />
                                                <span>কাস্টমারকে ট্র্যাকিং লিংক পাঠান (WhatsApp)</span>
                                            </a>

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const msg = buildTrackingMessage(order);
                                                    navigator.clipboard.writeText(msg);
                                                    toast.success("Steadfast ট্র্যাকিং মেসেজ ক্লিপবোর্ডে কপি হয়েছে!");
                                                }}
                                                className="px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
                                                title="ট্র্যাকিং মেসেজ কপি করুন"
                                            >
                                                <Copy className="w-3.5 h-3.5" />
                                                <span className="hidden sm:inline">কপি</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <p className="text-xs text-gray-600 leading-relaxed">
                                        এই অর্ডারটি ১-ক্লিকে সরাসরি Steadfast Courier-এ বুক করুন। বুকিং সফল হলে অর্ডার স্ট্যাটাস স্বয়ংক্রিয়ভাবে <strong>SHIPPED</strong> হয়ে যাবে এবং ট্র্যাকিং কোড জেনারেট হবে।
                                    </p>
                                    <button
                                        onClick={handleSteadfastDispatch}
                                        disabled={dispatchLoading || order.status === "CANCELLED"}
                                        className="w-full flex items-center justify-center gap-2 bg-green-600 text-white text-xs py-3 rounded-lg font-bold hover:bg-green-700 disabled:opacity-50 transition shadow-sm"
                                    >
                                        {dispatchLoading ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" /> Steadfast-এ বুকিং হচ্ছে...
                                            </>
                                        ) : (
                                            <>
                                                <Truck className="w-4 h-4" /> Send to Steadfast Courier
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Order Timeline Card */}
                        <div className="bg-white rounded-xl shadow-sm border p-6">
                            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                                <Clock className="w-4 h-4 text-gray-500" />
                                Order Timeline
                            </h3>

                            <div className="max-h-60 overflow-y-auto space-y-4 mb-4 pr-1">
                                {order.history.map(item => (
                                    <div key={item.id} className="relative pl-4 border-l-2 border-gray-100 pb-2 last:pb-0">
                                        <div className="absolute -left-[5px] top-1 w-2 h-2 rounded-full bg-blue-500"></div>
                                        <p className="text-[11px] text-gray-500 mb-0.5">{new Date(item.createdAt).toLocaleString()}</p>
                                        <p className="text-xs font-bold text-gray-800">{item.status}</p>
                                        {item.note && <p className="text-xs text-gray-600 mt-0.5 leading-relaxed bg-gray-50 p-1.5 rounded">"{item.note}"</p>}
                                    </div>
                                ))}
                            </div>

                            <form onSubmit={handleAddNote} className="pt-4 border-t">
                                <input
                                    type="text"
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                    placeholder="অর্ডারে কোনো নোট যোগ করুন..."
                                    className="w-full text-xs p-2.5 border rounded-lg mb-2 focus:ring-2 focus:ring-blue-500"
                                />
                                <button
                                    type="submit"
                                    disabled={noteLoading || !note.trim()}
                                    className="w-full bg-gray-900 text-white text-xs py-2 rounded-lg font-semibold hover:bg-gray-800 disabled:opacity-50 transition"
                                >
                                    {noteLoading ? "Saving..." : "Add Note"}
                                </button>
                            </form>
                        </div>

                        {/* Danger Zone: Delete Order */}
                        <div className="bg-red-50/60 rounded-xl border border-red-200 p-5">
                            <h4 className="text-xs font-bold text-red-800 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                                <Trash2 className="w-3.5 h-3.5 text-red-600" /> Danger Zone
                            </h4>
                            <p className="text-xs text-gray-600 mb-3 leading-relaxed">
                                এই অর্ডারটি সিস্টেম থেকে চিরতরে ডিলিট করতে নিচের বাটনে ক্লিক করুন।
                            </p>
                            <button
                                onClick={handleDeleteOrder}
                                disabled={deleteLoading}
                                className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white text-xs py-2.5 rounded-lg font-bold transition shadow-sm disabled:opacity-50"
                            >
                                {deleteLoading ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> ডিলিট হচ্ছে...
                                    </>
                                ) : (
                                    <>
                                        <Trash2 className="w-3.5 h-3.5" /> Delete This Order
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Edit Customer Info Modal */}
            {isEditCustomerModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100">
                        <div className="flex justify-between items-center px-6 py-4 border-b bg-gray-50">
                            <div>
                                <h3 className="font-bold text-gray-900 text-base">কাস্টমার তথ্য পরিবর্তন করুন</h3>
                                <p className="text-xs text-gray-500 mt-0.5">অর্ডার #{order.orderNumber} এর কাস্টমার ও ডেলিভারি বিবরণ</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsEditCustomerModalOpen(false)}
                                className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition"
                                disabled={editLoading}
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveCustomerInfo} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">
                                    কাস্টমারের নাম <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={editForm.customerName}
                                    onChange={(e) => setEditForm(prev => ({ ...prev, customerName: e.target.value }))}
                                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none transition"
                                    placeholder="গ্রাহকের সম্পূর্ণ নাম"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">
                                    ফোন নম্বর <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={editForm.phone}
                                    onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                                    className="w-full px-3 py-2 border rounded-lg text-sm font-mono focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none transition"
                                    placeholder="017xxxxxxxx"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">
                                    ডেলিভারি ঠিকানা (রোড, বাড়ি, এলাকা ইত্যাদি) <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    required
                                    rows={3}
                                    value={editForm.address}
                                    onChange={(e) => setEditForm(prev => ({ ...prev, address: e.target.value }))}
                                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none transition resize-none"
                                    placeholder="বাসা নং, রোড নং, এলাকা..."
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1">
                                        শহর / জেলা
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.city}
                                        onChange={(e) => setEditForm(prev => ({ ...prev, city: e.target.value }))}
                                        className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none transition"
                                        placeholder="Dhaka, Chattogram..."
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1">
                                        ডেলিভারি এরিয়া
                                    </label>
                                    <select
                                        value={editForm.deliveryArea}
                                        onChange={(e) => setEditForm(prev => ({ ...prev, deliveryArea: e.target.value }))}
                                        className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none transition bg-white"
                                    >
                                        <option value="INSIDE_DHAKA">ঢাকার ভিতরে (Inside Dhaka)</option>
                                        <option value="OUTSIDE_DHAKA">ঢাকার বাইরে (Outside Dhaka)</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2.5 pt-4 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={() => setIsEditCustomerModalOpen(false)}
                                    disabled={editLoading}
                                    className="px-4 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                                >
                                    বাতিল
                                </button>
                                <button
                                    type="submit"
                                    disabled={editLoading}
                                    className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition shadow-xs disabled:opacity-50"
                                >
                                    {editLoading ? (
                                        <>
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" /> সেভ হচ্ছে...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-3.5 h-3.5" /> সংরক্ষণ করুন
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminShell>
    );
}

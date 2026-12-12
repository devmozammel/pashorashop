"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/ui/DataTable";
import {
    Loader2,
    Trash2,
    Phone,
    MessageSquare,
    ShoppingCart,
    CheckCircle2,
    X,
    Truck,
    ArrowRight,
    Plus,
    Search,
    ShieldAlert,
    ShieldCheck,
    Ban,
    Send,
    Check,
    RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

const CALL_STATUS_OPTIONS = [
    { value: "NEW", label: "নতুন", cls: "bg-slate-100 text-slate-700 border-slate-200" },
    { value: "CALLED", label: "কল করা হয়েছে", cls: "bg-blue-50 text-blue-700 border-blue-200" },
    { value: "NO_ANSWER", label: "রিসিভ করেনি", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    { value: "FOLLOW_UP", label: "ফলো-আপ", cls: "bg-purple-50 text-purple-700 border-purple-200" },
    { value: "FAKE", label: "ভুয়া / বাতিল", cls: "bg-rose-50 text-rose-700 border-rose-200" },
];

function parseRowItems(rawItems) {
    let items = [];
    try {
        items = typeof rawItems === "string" ? JSON.parse(rawItems) : rawItems;
    } catch {
        items = [];
    }
    return Array.isArray(items) ? items : [];
}

function normalizePhoneDisplay(phone) {
    if (!phone) return "";
    let clean = phone.toString().replace(/\D/g, "");
    if (clean.startsWith("880") && clean.length >= 13) {
        clean = clean.slice(3);
        if (!clean.startsWith("0")) clean = "0" + clean;
    } else if (clean.startsWith("88") && clean.length >= 12) {
        clean = clean.slice(2);
        if (!clean.startsWith("0")) clean = "0" + clean;
    }
    if (clean.length === 10 && clean.startsWith("1")) {
        clean = "0" + clean;
    }
    if (clean.length > 11 && clean.includes("01")) {
        const idx = clean.indexOf("01");
        const candidate = clean.slice(idx, idx + 11);
        if (candidate.length === 11) clean = candidate;
    }
    return clean || phone;
}

function TrustBadge({ score }) {
    if (!score) return null;
    if (score.isBlacklisted) {
        return (
            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-red-100 text-red-700 border border-red-200">
                <Ban className="w-2.5 h-2.5" />
                ব্লকলিস্টেড
            </span>
        );
    }
    if (score.riskLevel === "HIGH_RISK") {
        return (
            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-rose-50 text-rose-700 border border-rose-200">
                <ShieldAlert className="w-2.5 h-2.5" />
                {score.badgeText || "হাই রিস্ক"}
            </span>
        );
    }
    if (score.riskLevel === "TRUSTED") {
        return (
            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-2.5 h-2.5" />
                {score.badgeText || "বিশ্বস্ত"} ({score.successRate}%)
            </span>
        );
    }
    return null;
}

function ReceiveHistoryBadge({ row, isChecking, onCheckCourier }) {
    const fraud = row.steadfastFraud;
    const score = row.customerScore;

    if (fraud?.ok) {
        const receivedPct =
            fraud.deliveryRatio !== null && fraud.deliveryRatio !== undefined
                ? Number(fraud.deliveryRatio)
                : 0;
        const notReceivedPct =
            fraud.returnRatio !== null && fraud.returnRatio !== undefined
                ? Number(fraud.returnRatio)
                : fraud.cancellationRatio !== null && fraud.cancellationRatio !== undefined
                ? Number(fraud.cancellationRatio)
                : receivedPct > 0
                ? Math.max(0, 100 - receivedPct)
                : 0;

        const receivedColor =
            receivedPct >= 80
                ? "text-emerald-700"
                : receivedPct >= 50
                ? "text-amber-700"
                : "text-rose-700";
        const notReceivedColor =
            notReceivedPct > 40
                ? "text-rose-700"
                : notReceivedPct > 15
                ? "text-amber-700"
                : "text-emerald-700";

        return (
            <div className="mt-1.5 bg-slate-50 border border-slate-200 rounded-lg p-1.5 space-y-1 max-w-[240px]">
                <div className="flex items-center justify-between gap-1.5 text-[10px] font-bold">
                    <div className="flex items-center gap-1.5">
                        <span className={receivedColor}>রিসিভ করেছে: {receivedPct}%</span>
                        <span className="text-slate-300">|</span>
                        <span className={notReceivedColor}>রিসিভ করেনি: {notReceivedPct}%</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => onCheckCourier(row, true)}
                        disabled={isChecking}
                        className="text-slate-400 hover:text-indigo-600 p-0.5 rounded transition"
                        title="Steadfast কুরিয়ার হিস্ট্রি রিফ্রেশ করুন"
                    >
                        <RefreshCw className={`w-3 h-3 ${isChecking ? "animate-spin text-indigo-600" : ""}`} />
                    </button>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden flex">
                    <div className="bg-emerald-500 h-full" style={{ width: `${Math.min(100, Math.max(0, receivedPct))}%` }} />
                    <div className="bg-rose-500 h-full" style={{ width: `${Math.min(100, Math.max(0, notReceivedPct))}%` }} />
                </div>
                <div className="flex items-center justify-between gap-1 text-[9px] text-slate-500">
                    <span className="truncate">
                        {fraud.volumeRange && fraud.volumeRange !== "N/A" ? fraud.volumeRange : "Steadfast কুরিয়ার"}
                    </span>
                    {fraud.totalReports > 0 && (
                        <span className="text-rose-600 font-bold shrink-0">রিপোর্ট: {fraud.totalReports}টি</span>
                    )}
                </div>
            </div>
        );
    }

    // Fallback to internal store order history (shows 0% when customer has not received any product)
    const delivered = score?.deliveredOrders || 0;
    const cancelled = score?.cancelledOrders || 0;
    const completed = delivered + cancelled;
    const receivedPct = delivered > 0 ? Math.round((delivered / completed) * 100) : 0;
    const notReceivedPct = completed > 0 ? Math.round((cancelled / completed) * 100) : 0;

    return (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span
                className={`inline-flex items-center gap-1.5 text-[10px] px-2 py-0.5 rounded-md font-bold border ${
                    receivedPct === 0
                        ? "bg-slate-100 text-slate-700 border-slate-200"
                        : receivedPct >= 80
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : receivedPct >= 50
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                }`}
                title={
                    completed > 0
                        ? `স্টোর অর্ডার: ${delivered}টি রিসিভ, ${cancelled}টি বাতিল`
                        : "এখনো কোনো প্রোডাক্ট রিসিভ করেনি"
                }
            >
                <span>রিসিভ করেছে: {receivedPct}%</span>
                <span className="opacity-40">|</span>
                <span className={notReceivedPct > 0 ? "text-rose-600" : ""}>
                    রিসিভ করেনি: {notReceivedPct}%
                </span>
            </span>

            {row.phone && (
                <button
                    type="button"
                    onClick={() => onCheckCourier(row, false)}
                    disabled={isChecking}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-1.5 py-0.5 rounded-md transition disabled:opacity-50"
                    title="Steadfast কুরিয়ার থেকে সারা দেশের রিসিভ হিস্ট্রি দেখুন"
                >
                    {isChecking ? (
                        <Loader2 className="w-2.5 h-2.5 animate-spin" />
                    ) : (
                        <Truck className="w-2.5 h-2.5" />
                    )}
                    <span>{isChecking ? "চেক হচ্ছে..." : "কুরিয়ার চেক"}</span>
                </button>
            )}
        </div>
    );
}

export default function AbandonedCartsPage() {
    const [checkouts, setCheckouts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkDeleting, setIsBulkDeleting] = useState(false);
    const [activeFilter, setActiveFilter] = useState("ALL");
    const [updatingStatusId, setUpdatingStatusId] = useState(null);
    const [sendingWaId, setSendingWaId] = useState(null);
    const [checkingFraudId, setCheckingFraudId] = useState(null);

    const handleCheckCourier = async (row, force = false) => {
        if (!row?.phone) return;
        setCheckingFraudId(row.id);
        try {
            const res = await fetch(
                `/api/admin/steadfast/fraud-check?phone=${encodeURIComponent(row.phone)}${force ? "&force=true" : ""}`
            );
            const data = await res.json();
            if (data.ok) {
                const targetPhone = normalizePhoneDisplay(row.phone);
                setCheckouts((prev) =>
                    prev.map((item) => {
                        if (item.id === row.id || (targetPhone && normalizePhoneDisplay(item.phone) === targetPhone)) {
                            return { ...item, steadfastFraud: data };
                        }
                        return item;
                    })
                );
                const taken = data.deliveryRatio !== null && data.deliveryRatio !== undefined ? `${data.deliveryRatio}%` : "0%";
                const notTaken = data.returnRatio !== null && data.returnRatio !== undefined ? `${data.returnRatio}%` : "0%";
                toast.success(`রিসিভ করেছে: ${taken} | রিসিভ করেনি: ${notTaken}`);
            } else {
                toast.error(data.message || "Steadfast থেকে কুরিয়ার হিস্ট্রি পাওয়া যায়নি");
            }
        } catch {
            toast.error("কুরিয়ার হিস্ট্রি চেক করতে সমস্যা হয়েছে");
        } finally {
            setCheckingFraudId(null);
        }
    };

    // Dynamic delivery fees from store_settings
    const [deliveryFees, setDeliveryFees] = useState({ inside: 70, outside: 130 });

    // Products for adding items in Confirm Modal
    const [products, setProducts] = useState([]);
    const [productsLoaded, setProductsLoaded] = useState(false);
    const [productSearch, setProductSearch] = useState("");

    // Confirm Order Modal State
    const [selectedCheckout, setSelectedCheckout] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [orderForm, setOrderForm] = useState({
        customerName: "",
        phone: "",
        address: "",
        city: "",
        deliveryArea: "INSIDE_DHAKA",
        deliveryFee: 70,
        discount: 0,
        advancePayment: 0,
        adminNote: "",
        autoBookCourier: false,
        items: [],
    });

    const fetchCheckouts = async () => {
        try {
            const res = await fetch("/api/admin/abandoned-checkouts");
            const data = await res.json();
            if (res.ok && data.ok) {
                setCheckouts(data.data);
                if (data.settings) {
                    setDeliveryFees({
                        inside: Number(data.settings.deliveryFeeInside ?? 70),
                        outside: Number(data.settings.deliveryFeeOutside ?? 130),
                    });
                }
            } else {
                toast.error(data.message || "Failed to load abandoned checkouts");
            }
        } catch (error) {
            console.error(error);
            toast.error("An error occurred while fetching abandoned checkouts");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchCheckouts();
    }, []);

    const filteredCheckouts = useMemo(() => {
        if (activeFilter === "ALL") return checkouts;
        if (activeFilter === "NO_ADDRESS") {
            return checkouts.filter((c) => !c.address || !c.address.trim());
        }
        return checkouts.filter((c) => (c.callStatus || "NEW") === activeFilter);
    }, [checkouts, activeFilter]);

    const handleCallStatusChange = async (id, callStatus) => {
        setUpdatingStatusId(id);
        try {
            const res = await fetch("/api/admin/abandoned-checkouts", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, callStatus }),
            });
            const data = await res.json();
            if (res.ok && data.ok) {
                setCheckouts((prev) =>
                    prev.map((c) => (c.id === id ? { ...c, callStatus } : c))
                );
                toast.success("কল স্ট্যাটাস আপডেট হয়েছে");
            } else {
                toast.error(data.message || "স্ট্যাটাস আপডেট ব্যর্থ হয়েছে");
            }
        } catch {
            toast.error("স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে");
        } finally {
            setUpdatingStatusId(null);
        }
    };

    const handleSendAutoWhatsApp = async (row) => {
        setSendingWaId(row.id);
        try {
            const res = await fetch(`/api/admin/abandoned-checkouts/${row.id}/remind`, {
                method: "POST",
            });
            const data = await res.json();
            if (res.ok && data.ok) {
                setCheckouts((prev) =>
                    prev.map((c) =>
                        c.id === row.id
                            ? { ...c, recoveryNotifiedAt: new Date().toISOString() }
                            : c
                    )
                );
                toast.success("WhatsApp API দিয়ে রিমাইন্ডার পাঠানো হয়েছে!");
            } else if (data.fallbackUrl) {
                window.open(data.fallbackUrl, "_blank", "noopener,noreferrer");
                toast.info(data.message || "WhatsApp ওয়েব লিংক খোলা হয়েছে");
            } else {
                toast.error(data.message || "WhatsApp পাঠানো যায়নি");
            }
        } catch {
            window.open(getWhatsAppLink(row.phone, row.name), "_blank", "noopener,noreferrer");
        } finally {
            setSendingWaId(null);
        }
    };

    const ensureProductsLoaded = async () => {
        if (productsLoaded) return;
        try {
            const res = await fetch("/api/admin/products");
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data)) {
                    setProducts(data.filter((p) => p.isActive !== false));
                    setProductsLoaded(true);
                }
            }
        } catch {
            // non-fatal
        }
    };

    const matchedProducts = useMemo(() => {
        const q = productSearch.trim().toLowerCase();
        if (!q) return [];
        return products
            .filter(
                (p) =>
                    p.name?.toLowerCase().includes(q) ||
                    p.sku?.toLowerCase().includes(q)
            )
            .slice(0, 6);
    }, [products, productSearch]);

    const openConfirmModal = (row) => {
        ensureProductsLoaded();
        setProductSearch("");

        const parsedItems = parseRowItems(row.items).map((item) => ({
            productId: item.productId,
            variantId: item.variantId || null,
            name: item.name || "Product",
            quantity: Number(item.quantity || 1),
            unitPrice: Number(item.price ?? item.unitPrice ?? 0),
        }));

        const itemsSubtotal = parsedItems.reduce(
            (sum, i) => sum + i.unitPrice * i.quantity,
            0
        );
        const inferredShipping = Math.max(0, Number(row.total || 0) - itemsSubtotal);
        const cityLower = (row.city || "").toLowerCase();
        const addrLower = (row.address || "").toLowerCase();
        const isOutside =
            cityLower.includes("outside") ||
            addrLower.includes("outside") ||
            inferredShipping >= deliveryFees.outside - 10;

        const deliveryArea = isOutside ? "OUTSIDE_DHAKA" : "INSIDE_DHAKA";
        const deliveryFee = isOutside ? deliveryFees.outside : deliveryFees.inside;

        setOrderForm({
            customerName: row.name || "",
            phone: normalizePhoneDisplay(row.phone || ""),
            address: row.address || "",
            city: row.city || (isOutside ? "Outside Dhaka" : "Dhaka"),
            deliveryArea,
            deliveryFee,
            discount: 0,
            advancePayment: 0,
            adminNote: "Recovered from Abandoned Carts",
            autoBookCourier: false,
            items: parsedItems,
        });
        setSelectedCheckout(row);
    };

    const closeConfirmModal = () => {
        if (isSubmitting) return;
        setSelectedCheckout(null);
    };

    const handleAreaChange = (area) => {
        const fee = area === "INSIDE_DHAKA" ? deliveryFees.inside : deliveryFees.outside;
        setOrderForm((prev) => ({
            ...prev,
            deliveryArea: area,
            deliveryFee: fee,
            city:
                !prev.city || prev.city === "Dhaka" || prev.city === "Outside Dhaka"
                    ? area === "INSIDE_DHAKA"
                        ? "Dhaka"
                        : "Outside Dhaka"
                    : prev.city,
        }));
    };

    const handleItemChange = (idx, field, value) => {
        setOrderForm((prev) => {
            const next = [...prev.items];
            next[idx] = {
                ...next[idx],
                [field]: Math.max(field === "quantity" ? 1 : 0, Number(value) || 0),
            };
            return { ...prev, items: next };
        });
    };

    const handleRemoveItem = (idx) => {
        setOrderForm((prev) => ({
            ...prev,
            items: prev.items.filter((_, i) => i !== idx),
        }));
    };

    const handleAddProductToOrder = (product, variant = null) => {
        const basePrice = variant
            ? Number(
                  variant.salePrice ??
                      variant.price ??
                      (product.salePrice ?? product.price) + (variant.priceAdjustment || 0)
              )
            : Number(product.salePrice ?? product.price ?? 0);

        const variantLabel = variant
            ? ` (${[variant.size, variant.color].filter(Boolean).join(" ")})`
            : "";
        const displayName = `${product.name}${variantLabel}`.trim();

        setOrderForm((prev) => {
            const existingIdx = prev.items.findIndex(
                (i) =>
                    i.productId === product.id &&
                    (i.variantId || null) === (variant?.id || null)
            );
            if (existingIdx >= 0) {
                const next = [...prev.items];
                next[existingIdx] = {
                    ...next[existingIdx],
                    quantity: next[existingIdx].quantity + 1,
                };
                return { ...prev, items: next };
            }
            return {
                ...prev,
                items: [
                    ...prev.items,
                    {
                        productId: product.id,
                        variantId: variant?.id || null,
                        name: displayName,
                        quantity: 1,
                        unitPrice: basePrice,
                    },
                ],
            };
        });
        setProductSearch("");
        toast.success(`${displayName} অর্ডারে যোগ করা হয়েছে`);
    };

    const handleConfirmSubmit = async (e) => {
        e.preventDefault();
        if (!selectedCheckout) return;

        if (!orderForm.customerName.trim()) {
            toast.error("কাস্টমারের নাম দিন");
            return;
        }
        if (!orderForm.phone.trim() || orderForm.phone.replace(/\D/g, "").length < 10) {
            toast.error("সঠিক ফোন নম্বর দিন");
            return;
        }
        if (!orderForm.address.trim() || orderForm.address.trim().length < 3) {
            toast.error("ডেলিভারি ঠিকানা দিন");
            return;
        }
        if (!orderForm.items.length) {
            toast.error("অন্তত ১টি প্রোডাক্ট থাকতে হবে");
            return;
        }

        setIsSubmitting(true);
        try {
            const res = await fetch(
                `/api/admin/abandoned-checkouts/${selectedCheckout.id}/confirm`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(orderForm),
                }
            );
            const data = await res.json();

            if (!res.ok || !data.ok) {
                toast.error(data.message || "অর্ডার কনফার্ম করতে সমস্যা হয়েছে");
                return;
            }

            setCheckouts((prev) => prev.filter((c) => c.id !== selectedCheckout.id));
            setSelectedCheckout(null);

            if (data.courierBooking?.ok) {
                toast.success(
                    `অর্ডার #${data.data.orderNumber} কনফার্ম ও Steadfast-এ বুক হয়েছে (Tracking: ${data.courierBooking.trackingCode})`
                );
            } else if (
                orderForm.autoBookCourier &&
                data.courierBooking &&
                !data.courierBooking.ok
            ) {
                toast.warning(
                    `অর্ডার #${data.data.orderNumber} Orders-এ কনফার্ম হয়েছে, তবে Steadfast বুকিং ব্যর্থ হয়েছে: ${data.courierBooking.message}`
                );
            } else {
                toast.success(
                    `অর্ডার #${data.data.orderNumber} সফলভাবে Orders পেইজে কনফার্ম হয়েছে!`
                );
            }
        } catch (error) {
            console.error(error);
            toast.error("অর্ডার কনফার্ম করতে ত্রুটি হয়েছে");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm("Are you sure you want to delete this abandoned checkout?")) return;
        try {
            const res = await fetch(`/api/admin/abandoned-checkouts?id=${id}`, {
                method: "DELETE",
            });
            const data = await res.json();
            if (res.ok && data.ok) {
                toast.success("Abandoned checkout deleted");
                setCheckouts((prev) => prev.filter((c) => c.id !== id));
            } else {
                toast.error(data.message || "Delete failed");
            }
        } catch (error) {
            console.error(error);
            toast.error("Error deleting abandoned checkout");
        }
    };

    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return;
        if (!confirm(`আপনি কি সিলেক্ট করা ${selectedIds.length}টি এন্ট্রি ডিলিট করতে চান?`)) {
            return;
        }
        setIsBulkDeleting(true);
        try {
            const res = await fetch("/api/admin/abandoned-checkouts", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ids: selectedIds }),
            });
            const data = await res.json();
            if (res.ok && data.ok) {
                toast.success(data.message || `${selectedIds.length}টি এন্ট্রি ডিলিট হয়েছে`);
                const deletedSet = new Set(selectedIds);
                setCheckouts((prev) => prev.filter((c) => !deletedSet.has(c.id)));
                setSelectedIds([]);
            } else {
                toast.error(data.message || "Bulk delete failed");
            }
        } catch (error) {
            console.error(error);
            toast.error("বাল্ক ডিলিট করতে সমস্যা হয়েছে");
        } finally {
            setIsBulkDeleting(false);
        }
    };

    const handleCleanupOld = async (days = 7) => {
        if (!confirm(`${days} দিনের চেয়ে পুরনো সব অ্যাবানডনড চেকআউট ডিলিট করতে চান?`)) {
            return;
        }
        setIsBulkDeleting(true);
        try {
            const res = await fetch(`/api/admin/abandoned-checkouts?olderThanDays=${days}`, {
                method: "DELETE",
            });
            const data = await res.json();
            if (res.ok && data.ok) {
                toast.success(data.message);
                await fetchCheckouts();
            } else {
                toast.error(data.message || "Cleanup failed");
            }
        } catch (error) {
            console.error(error);
            toast.error("পুরনো ডাটা ক্লিয়ার করতে সমস্যা হয়েছে");
        } finally {
            setIsBulkDeleting(false);
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat("en-BD", {
            style: "currency",
            currency: "BDT",
            minimumFractionDigits: 0,
        }).format(amount);
    };

    const getWhatsAppLink = (phoneInput, nameInput) => {
        let cleanPhone = phoneInput.replace(/\D/g, "");
        if (cleanPhone.startsWith("0")) {
            cleanPhone = "88" + cleanPhone;
        } else if (cleanPhone.startsWith("1") && cleanPhone.length === 10) {
            cleanPhone = "880" + cleanPhone;
        }
        const message =
            encodeURIComponent(`আসসালামু আলাইকুম ${nameInput || "স্যার/ম্যাম"}! আপনি Pashora Shop (pashorashop.com) থেকে আপনার পছন্দের পণ্যটি অর্ডার করার চেষ্টা করছিলেন, কিন্তু হয়তো কোনো কারণে অর্ডারটি সম্পন্ন করতে পারেননি। 

আপনাকে একটি বিশেষ ছাড় বা ফ্রি হোম ডেলিভারি সুবিধার মাধ্যমে অর্ডারটি সম্পন্ন করতে সাহায্য করতে চাই। আপনি কি পণ্যটি নিতে আগ্রহী? আমাদের জানালে এখনই কনফার্ম করে দিচ্ছি। ধন্যবাদ!`);
        return `https://wa.me/${cleanPhone}?text=${message}`;
    };

    const formSubtotal = orderForm.items.reduce(
        (sum, item) => sum + Number(item.unitPrice || 0) * Number(item.quantity || 1),
        0
    );
    const formTotal = Math.max(
        0,
        formSubtotal + Number(orderForm.deliveryFee || 0) - Number(orderForm.discount || 0)
    );
    const formCod = Math.max(0, formTotal - Number(orderForm.advancePayment || 0));

    const columns = [
        {
            header: "Customer Details",
            cell: (row) => (
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-bold text-gray-900">{row.name}</p>
                        <TrustBadge score={row.customerScore} />
                        {row.alreadyOrdered && (
                            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                <Check className="w-2.5 h-2.5" />
                                অর্ডার করেছে (#{row.recentOrderNumber})
                            </span>
                        )}
                    </div>
                    <p className="text-sm text-gray-500 font-mono">{row.phone}</p>
                    {row.address ? (
                        <p
                            className="text-xs text-gray-500 max-w-xs truncate"
                            title={`${row.address}${row.city ? ", " + row.city : ""}`}
                        >
                            {row.address}
                            {row.city ? `, ${row.city}` : ""}
                        </p>
                    ) : (
                        <p className="text-xs text-amber-600 font-medium">ঠিকানা দেওয়া হয়নি</p>
                    )}
                    <ReceiveHistoryBadge
                        row={row}
                        isChecking={checkingFraudId === row.id}
                        onCheckCourier={handleCheckCourier}
                    />
                </div>
            ),
        },
        {
            header: "Cart Items",
            cell: (row) => {
                const items = parseRowItems(row.items);
                return (
                    <div className="space-y-1">
                        {items.length > 0 ? (
                            items.map((item, idx) => (
                                <div key={idx} className="text-xs text-gray-600 flex items-center gap-1">
                                    <span className="font-semibold text-gray-800">{item.name}</span>
                                    <span>({item.quantity}x)</span>
                                    <span className="text-gray-400 font-mono">৳{item.price}</span>
                                </div>
                            ))
                        ) : (
                            <span className="text-xs text-red-500">No items</span>
                        )}
                    </div>
                );
            },
        },
        {
            header: "Total",
            cell: (row) => (
                <span className="font-semibold text-gray-900">{formatCurrency(row.total)}</span>
            ),
        },
        {
            header: "Call Status",
            cell: (row) => {
                const current = row.callStatus || "NEW";
                const meta =
                    CALL_STATUS_OPTIONS.find((o) => o.value === current) ||
                    CALL_STATUS_OPTIONS[0];
                return (
                    <div className="space-y-1">
                        <select
                            value={current}
                            disabled={updatingStatusId === row.id}
                            onChange={(e) => handleCallStatusChange(row.id, e.target.value)}
                            className={`text-[11px] font-semibold px-2 py-1 rounded-md border focus:outline-none cursor-pointer ${meta.cls}`}
                        >
                            {CALL_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                        {row.recoveryNotifiedAt && (
                            <p className="text-[10px] text-emerald-600 font-medium">
                                WA রিমাইন্ডার পাঠানো হয়েছে
                            </p>
                        )}
                    </div>
                );
            },
        },
        {
            header: "Last Activity",
            cell: (row) => (
                <span className="text-xs text-gray-500">
                    {formatDistanceToNow(new Date(row.updatedAt), { addSuffix: true })}
                </span>
            ),
        },
        {
            header: "Actions",
            cell: (row) => (
                <div className="flex items-center gap-1.5">
                    <button
                        onClick={() => openConfirmModal(row)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors shadow-sm"
                        title="Confirm & Send to Orders"
                    >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        কনফার্ম
                    </button>
                    <a
                        href={`tel:${row.phone}`}
                        className="p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded transition-colors"
                        title="Call Customer"
                    >
                        <Phone className="w-4 h-4" />
                    </a>
                    <button
                        onClick={() => handleSendAutoWhatsApp(row)}
                        disabled={sendingWaId === row.id}
                        className="p-1.5 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors disabled:opacity-50"
                        title="Send WhatsApp Recovery Message"
                    >
                        {sendingWaId === row.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Send className="w-4 h-4" />
                        )}
                    </button>
                    <a
                        href={getWhatsAppLink(row.phone, row.name)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 text-teal-600 bg-teal-50 hover:bg-teal-100 rounded transition-colors"
                        title="Open in WhatsApp"
                    >
                        <MessageSquare className="w-4 h-4" />
                    </a>
                    <button
                        onClick={() => handleDelete(row.id)}
                        className="p-1.5 text-red-600 bg-red-50 hover:bg-red-100 rounded transition-colors"
                        title="Delete Entry"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            ),
        },
    ];

    return (
        <AdminShell title="Abandoned Carts Recovery">
            <div className="bg-white rounded-xl shadow-sm border p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-orange-100 text-orange-600">
                            <ShoppingCart className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-900">Abandoned Checkouts</h2>
                            <p className="text-sm text-gray-500">
                                কাস্টমারের সাথে কথা বলে কল স্ট্যাটাস আপডেট করুন এবং সরাসরি Orders পেইজে কনফার্ম করুন।
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {selectedIds.length > 0 && (
                            <button
                                onClick={handleBulkDelete}
                                disabled={isBulkDeleting}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-60"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                সিলেক্টেড ডিলিট ({selectedIds.length})
                            </button>
                        )}
                        <button
                            onClick={() => handleCleanupOld(7)}
                            disabled={isBulkDeleting}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors disabled:opacity-60"
                            title="৭ দিনের চেয়ে পুরনো সব ড্রাফট মুছে ফেলুন"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            ৭ দিনের পুরনো মুছুন
                        </button>
                        <Link
                            href="/admin/orders"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                        >
                            Orders পেইজ দেখুন
                            <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { key: "ALL", label: `সব (${checkouts.length})` },
                        {
                            key: "NEW",
                            label: `নতুন (${checkouts.filter((c) => (c.callStatus || "NEW") === "NEW").length})`,
                        },
                        {
                            key: "FOLLOW_UP",
                            label: `ফলো-আপ (${checkouts.filter((c) => c.callStatus === "FOLLOW_UP").length})`,
                        },
                        {
                            key: "CALLED",
                            label: `কল করা হয়েছে (${checkouts.filter((c) => c.callStatus === "CALLED").length})`,
                        },
                        {
                            key: "NO_ANSWER",
                            label: `রিসিভ করেনি (${checkouts.filter((c) => c.callStatus === "NO_ANSWER").length})`,
                        },
                        {
                            key: "NO_ADDRESS",
                            label: `ঠিকানা নেই (${checkouts.filter((c) => !c.address || !c.address.trim()).length})`,
                        },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveFilter(tab.key)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                                activeFilter === tab.key
                                    ? "bg-emerald-600 text-white border-emerald-600"
                                    : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {isLoading ? (
                    <div className="flex justify-center flex-col items-center py-20">
                        <Loader2 className="w-8 h-8 animate-spin text-gray-400 mb-4" />
                        <p className="text-gray-500 text-sm">Loading checkouts...</p>
                    </div>
                ) : (
                    <DataTable
                        columns={columns}
                        data={filteredCheckouts}
                        searchKey={["name", "phone", "address"]}
                        onSelectionChange={setSelectedIds}
                    />
                )}
            </div>

            {selectedCheckout && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl border w-full max-w-xl max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white z-10">
                            <div>
                                <h3 className="text-base font-bold text-gray-900">
                                    অর্ডার কনফার্ম করুন
                                </h3>
                                <p className="text-xs text-gray-500">
                                    কনফার্ম করলে অর্ডারটি সরাসরি Orders পেইজে চলে যাবে।
                                </p>
                            </div>
                            <button
                                onClick={closeConfirmModal}
                                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleConfirmSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                                        কাস্টমারের নাম *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={orderForm.customerName}
                                        onChange={(e) =>
                                            setOrderForm((prev) => ({
                                                ...prev,
                                                customerName: e.target.value,
                                            }))
                                        }
                                        className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                                        ফোন নম্বর *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={orderForm.phone}
                                        onChange={(e) =>
                                            setOrderForm((prev) => ({
                                                ...prev,
                                                phone: e.target.value,
                                            }))
                                        }
                                        className="w-full px-3 py-2 text-sm border rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1">
                                    সম্পূর্ণ ঠিকানা *
                                </label>
                                <textarea
                                    rows={2}
                                    required
                                    placeholder="বাসা/রোড/থানা/জেলা লিখুন..."
                                    value={orderForm.address}
                                    onChange={(e) =>
                                        setOrderForm((prev) => ({
                                            ...prev,
                                            address: e.target.value,
                                        }))
                                    }
                                    className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                                        !orderForm.address.trim()
                                            ? "border-amber-400 bg-amber-50/40"
                                            : ""
                                    }`}
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                                        ডেলিভারি এরিয়া
                                    </label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleAreaChange("INSIDE_DHAKA")}
                                            className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors ${
                                                orderForm.deliveryArea === "INSIDE_DHAKA"
                                                    ? "bg-emerald-50 border-emerald-500 text-emerald-700"
                                                    : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                                            }`}
                                        >
                                            ঢাকার ভেতরে (৳{deliveryFees.inside})
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleAreaChange("OUTSIDE_DHAKA")}
                                            className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors ${
                                                orderForm.deliveryArea === "OUTSIDE_DHAKA"
                                                    ? "bg-emerald-50 border-emerald-500 text-emerald-700"
                                                    : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                                            }`}
                                        >
                                            ঢাকার বাইরে (৳{deliveryFees.outside})
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                                        শহর / জেলা
                                    </label>
                                    <input
                                        type="text"
                                        value={orderForm.city}
                                        onChange={(e) =>
                                            setOrderForm((prev) => ({
                                                ...prev,
                                                city: e.target.value,
                                            }))
                                        }
                                        className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                            </div>

                            {/* Items + Add Product Search */}
                            <div className="border rounded-xl p-3 bg-gray-50 space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <p className="text-xs font-bold text-gray-700">প্রোডাক্ট সমূহ</p>
                                    <span className="text-[11px] text-gray-500">
                                        {orderForm.items.length} টি আইটেম
                                    </span>
                                </div>

                                {orderForm.items.map((item, idx) => (
                                    <div
                                        key={idx}
                                        className="flex flex-wrap items-center justify-between gap-2 bg-white p-2 rounded-lg border text-xs"
                                    >
                                        <span className="font-semibold text-gray-800 flex-1 min-w-[140px]">
                                            {item.name}
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <label className="text-gray-500">Qty:</label>
                                            <input
                                                type="number"
                                                min={1}
                                                value={item.quantity}
                                                onChange={(e) =>
                                                    handleItemChange(idx, "quantity", e.target.value)
                                                }
                                                className="w-14 px-2 py-1 border rounded text-center"
                                            />
                                            <label className="text-gray-500">৳</label>
                                            <input
                                                type="number"
                                                min={0}
                                                value={item.unitPrice}
                                                onChange={(e) =>
                                                    handleItemChange(idx, "unitPrice", e.target.value)
                                                }
                                                className="w-20 px-2 py-1 border rounded text-right font-mono"
                                            />
                                            {orderForm.items.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveItem(idx)}
                                                    className="text-red-500 hover:text-red-700 p-1"
                                                    title="Remove item"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}

                                {/* Add Another Product Search */}
                                <div className="relative pt-1">
                                    <div className="relative">
                                        <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                                        <input
                                            type="text"
                                            placeholder="আরও প্রোডাক্ট যোগ করতে নাম লিখুন..."
                                            value={productSearch}
                                            onChange={(e) => setProductSearch(e.target.value)}
                                            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                        />
                                    </div>

                                    {matchedProducts.length > 0 && (
                                        <div className="mt-1 bg-white border rounded-lg shadow-md max-h-44 overflow-y-auto divide-y">
                                            {matchedProducts.map((p) => {
                                                const activeVariants = (p.variants || []).filter(
                                                    (v) => v.isActive !== false
                                                );
                                                if (activeVariants.length > 0) {
                                                    return activeVariants.map((v) => {
                                                        const vPrice = Number(
                                                            v.salePrice ??
                                                                v.price ??
                                                                (p.salePrice ?? p.price) +
                                                                    (v.priceAdjustment || 0)
                                                        );
                                                        return (
                                                            <button
                                                                key={`${p.id}-${v.id}`}
                                                                type="button"
                                                                onClick={() =>
                                                                    handleAddProductToOrder(p, v)
                                                                }
                                                                className="w-full flex items-center justify-between px-3 py-2 text-left text-xs hover:bg-emerald-50 transition-colors"
                                                            >
                                                                <span className="font-medium text-gray-800">
                                                                    {p.name}{" "}
                                                                    <span className="text-gray-500">
                                                                        ({[v.size, v.color].filter(Boolean).join(" ")})
                                                                    </span>
                                                                </span>
                                                                <span className="inline-flex items-center gap-1 font-mono text-emerald-700 font-semibold">
                                                                    ৳{vPrice}
                                                                    <Plus className="w-3.5 h-3.5" />
                                                                </span>
                                                            </button>
                                                        );
                                                    });
                                                }
                                                return (
                                                    <button
                                                        key={p.id}
                                                        type="button"
                                                        onClick={() => handleAddProductToOrder(p)}
                                                        className="w-full flex items-center justify-between px-3 py-2 text-left text-xs hover:bg-emerald-50 transition-colors"
                                                    >
                                                        <span className="font-medium text-gray-800">
                                                            {p.name}
                                                        </span>
                                                        <span className="inline-flex items-center gap-1 font-mono text-emerald-700 font-semibold">
                                                            ৳{p.salePrice ?? p.price}
                                                            <Plus className="w-3.5 h-3.5" />
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                                        ডেলিভারি চার্জ (৳)
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={orderForm.deliveryFee}
                                        onChange={(e) =>
                                            setOrderForm((prev) => ({
                                                ...prev,
                                                deliveryFee: Number(e.target.value || 0),
                                            }))
                                        }
                                        className="w-full px-3 py-1.5 text-sm border rounded-lg font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                                        ডিসকাউন্ট (৳)
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={orderForm.discount}
                                        onChange={(e) =>
                                            setOrderForm((prev) => ({
                                                ...prev,
                                                discount: Number(e.target.value || 0),
                                            }))
                                        }
                                        className="w-full px-3 py-1.5 text-sm border rounded-lg font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                                        অ্যাডভান্স (৳)
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={orderForm.advancePayment}
                                        onChange={(e) =>
                                            setOrderForm((prev) => ({
                                                ...prev,
                                                advancePayment: Number(e.target.value || 0),
                                            }))
                                        }
                                        className="w-full px-3 py-1.5 text-sm border rounded-lg font-mono"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1">
                                    অ্যাডমিন নোট
                                </label>
                                <input
                                    type="text"
                                    value={orderForm.adminNote}
                                    onChange={(e) =>
                                        setOrderForm((prev) => ({
                                            ...prev,
                                            adminNote: e.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-1.5 text-sm border rounded-lg"
                                />
                            </div>

                            <label className="flex items-center gap-2.5 p-3 rounded-xl border bg-blue-50/50 border-blue-100 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={orderForm.autoBookCourier}
                                    onChange={(e) =>
                                        setOrderForm((prev) => ({
                                            ...prev,
                                            autoBookCourier: e.target.checked,
                                        }))
                                    }
                                    className="w-4 h-4 accent-emerald-600 rounded"
                                />
                                <Truck className="w-4 h-4 text-blue-600 shrink-0" />
                                <span className="text-xs font-semibold text-gray-800">
                                    সাথে সাথে Steadfast কুরিয়ারেও বুকিং করুন (ঐচ্ছিক)
                                </span>
                            </label>

                            <div className="flex items-center justify-between pt-3 border-t">
                                <div className="text-sm">
                                    <span className="text-gray-500">মোট বিল: </span>
                                    <span className="font-bold text-gray-900 font-mono">
                                        ৳{formTotal}
                                    </span>
                                    {orderForm.advancePayment > 0 && (
                                        <span className="ml-2 text-xs text-emerald-700 font-semibold">
                                            (COD: ৳{formCod})
                                        </span>
                                    )}
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={closeConfirmModal}
                                        disabled={isSubmitting}
                                        className="px-4 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg"
                                    >
                                        বাতিল
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-60"
                                    >
                                        {isSubmitting ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <CheckCircle2 className="w-4 h-4" />
                                        )}
                                        অর্ডার কনফার্ম করুন
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminShell>
    );
}

"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Printer, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

function BulkPrintContent() {
    const searchParams = useSearchParams();
    const idsParam = searchParams.get("ids") || "";

    const [orders, setOrders] = useState([]);
    const [store, setStore] = useState({
        siteName: "Pashora Shop",
        address: "Dhaka, Bangladesh",
        supportPhone: "",
        supportEmail: "",
    });
    const [mode, setMode] = useState("label"); // "label" | "invoice"
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const orderIds = idsParam
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

        if (orderIds.length === 0) {
            setError("কোনো অর্ডার সিলেক্ট করা হয়নি।");
            setLoading(false);
            return;
        }

        async function loadOrders() {
            try {
                const res = await fetch("/api/admin/orders/bulk-print", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ orderIds }),
                });
                const data = await res.json();
                if (res.ok && data.ok) {
                    setOrders(data.data || []);
                    if (data.store) setStore(data.store);
                } else {
                    setError(data.message || "অর্ডার লোড করা যায়নি");
                }
            } catch {
                setError("অর্ডার লোড করতে সমস্যা হয়েছে");
            } finally {
                setLoading(false);
            }
        }
        loadOrders();
    }, [idsParam]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="flex items-center gap-2 text-slate-600 text-sm">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    প্রিন্ট প্রিভিউ লোড হচ্ছে...
                </div>
            </div>
        );
    }

    if (error || orders.length === 0) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3 p-6">
                <p className="text-rose-600 font-semibold">{error || "কোনো অর্ডার পাওয়া যায়নি"}</p>
                <Link
                    href="/admin/orders"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Orders পেইজে ফিরে যান
                </Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-100 print:bg-white">
            {/* Print Controls Bar */}
            <div className="print:hidden sticky top-0 z-20 bg-white border-b px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3">
                    <Link
                        href="/admin/orders"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Orders
                    </Link>
                    <span className="text-sm font-bold text-slate-800">
                        মোট {orders.length}টি অর্ডার প্রিন্টের জন্য প্রস্তুত
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <div className="inline-flex bg-slate-100 p-1 rounded-lg border text-xs">
                        <button
                            onClick={() => setMode("label")}
                            className={`px-3 py-1 rounded-md font-semibold transition ${
                                mode === "label"
                                    ? "bg-white text-slate-900 shadow-xs"
                                    : "text-slate-600"
                            }`}
                        >
                            থার্মাল লেবেল (4x6)
                        </button>
                        <button
                            onClick={() => setMode("invoice")}
                            className={`px-3 py-1 rounded-md font-semibold transition ${
                                mode === "invoice"
                                    ? "bg-white text-slate-900 shadow-xs"
                                    : "text-slate-600"
                            }`}
                        >
                            A4 ইনভয়েস
                        </button>
                    </div>
                    <button
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs"
                    >
                        <Printer className="w-4 h-4" />
                        প্রিন্ট করুন
                    </button>
                </div>
            </div>

            {/* Print Area */}
            <div className="p-6 print:p-0 space-y-6 print:space-y-0">
                {orders.map((order) => {
                    const codAmount =
                        order.paymentStatus === "PAID" || order.paymentMethod === "ONLINE"
                            ? 0
                            : Math.max(
                                  0,
                                  Number(order.total || 0) - Number(order.advancePayment || 0)
                              );

                    if (mode === "label") {
                        return (
                            <div
                                key={order.id}
                                className="mx-auto bg-white border-2 border-slate-900 p-4 text-slate-900 w-full max-w-[380px] print:max-w-none print:w-[100mm] print:min-h-[145mm] print:break-after-page print:border print:p-3 flex flex-col justify-between"
                            >
                                <div>
                                    {/* Store Header */}
                                    <div className="flex items-start justify-between border-b-2 border-slate-900 pb-2 mb-2">
                                        <div>
                                            <div className="font-black text-lg uppercase tracking-tight">
                                                {store.siteName}
                                            </div>
                                            {store.supportPhone && (
                                                <div className="text-[11px] font-mono">
                                                    Hotline: {store.supportPhone}
                                                </div>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xs font-bold font-mono">
                                                #{order.orderNumber}
                                            </div>
                                            <div className="text-[10px] text-slate-600">
                                                {new Date(order.createdAt).toLocaleDateString("en-GB")}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Courier / Tracking */}
                                    {(order.courierName || order.trackingNumber) && (
                                        <div className="bg-slate-900 text-white px-2.5 py-1.5 rounded mb-2 flex items-center justify-between text-xs font-mono">
                                            <span className="font-bold uppercase">
                                                {order.courierName || "COURIER"}
                                            </span>
                                            <span className="font-bold">
                                                {order.trackingNumber || "N/A"}
                                            </span>
                                        </div>
                                    )}

                                    {/* Customer Info */}
                                    <div className="border border-slate-300 rounded p-2.5 mb-2 space-y-1">
                                        <div className="text-[10px] font-bold uppercase text-slate-500">
                                            Recipient (প্রাপক)
                                        </div>
                                        <div className="font-bold text-sm">{order.customerName}</div>
                                        <div className="font-mono font-bold text-sm">
                                            {order.phone}
                                        </div>
                                        <div className="text-xs leading-snug">
                                            {order.address}
                                            {order.city ? `, ${order.city}` : ""}
                                        </div>
                                    </div>

                                    {/* Items */}
                                    <div className="border-t border-b border-dashed border-slate-400 py-2 mb-2">
                                        <div className="text-[10px] font-bold uppercase text-slate-500 mb-1">
                                            Items ({order.items?.length || 0})
                                        </div>
                                        <div className="space-y-1 text-xs">
                                            {(order.items || []).map((item) => (
                                                <div
                                                    key={item.id}
                                                    className="flex justify-between gap-2"
                                                >
                                                    <span className="truncate">
                                                        {item.name} x{item.quantity}
                                                    </span>
                                                    <span className="font-mono shrink-0">
                                                        ৳{item.total}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* COD Box */}
                                <div className="border-2 border-slate-900 rounded p-2.5 flex items-center justify-between bg-slate-50 print:bg-white">
                                    <div>
                                        <div className="text-[10px] font-bold uppercase text-slate-600">
                                            {codAmount > 0 ? "Cash on Delivery" : "Paid Order"}
                                        </div>
                                        <div className="text-[11px] text-slate-500">
                                            Total: ৳{order.total}
                                            {order.advancePayment > 0
                                                ? ` | Adv: ৳${order.advancePayment}`
                                                : ""}
                                        </div>
                                    </div>
                                    <div className="text-xl font-black font-mono">
                                        ৳{codAmount}
                                    </div>
                                </div>
                            </div>
                        );
                    }

                    // A4 Invoice Mode
                    return (
                        <div
                            key={order.id}
                            className="mx-auto bg-white border p-8 max-w-3xl text-slate-900 print:border-0 print:max-w-none print:break-after-page"
                        >
                            <div className="flex justify-between items-start border-b pb-5 mb-5">
                                <div>
                                    <h1 className="text-2xl font-black tracking-tight">INVOICE</h1>
                                    <p className="text-sm font-mono text-slate-600">
                                        #{order.orderNumber}
                                    </p>
                                    {order.trackingNumber && (
                                        <p className="text-xs font-mono text-slate-500 mt-0.5">
                                            {order.courierName}: {order.trackingNumber}
                                        </p>
                                    )}
                                </div>
                                <div className="text-right">
                                    <div className="font-black text-xl uppercase">
                                        {store.siteName}
                                    </div>
                                    <p className="text-xs text-slate-600">{store.address}</p>
                                    {store.supportPhone && (
                                        <p className="text-xs text-slate-600">{store.supportPhone}</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-6 mb-6 text-sm">
                                <div className="bg-slate-50 p-3.5 rounded-lg border">
                                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">
                                        Bill & Ship To
                                    </div>
                                    <p className="font-bold">{order.customerName}</p>
                                    <p className="font-mono text-xs">{order.phone}</p>
                                    <p className="text-xs text-slate-600 mt-1">
                                        {order.address}
                                        {order.city ? `, ${order.city}` : ""}
                                    </p>
                                </div>
                                <div className="text-right space-y-1 text-xs">
                                    <div>
                                        <span className="text-slate-500">Date: </span>
                                        <span className="font-semibold">
                                            {new Date(order.createdAt).toLocaleDateString("en-GB")}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-slate-500">Payment: </span>
                                        <span className="font-semibold">
                                            {order.paymentMethod} ({order.paymentStatus})
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-slate-500">Status: </span>
                                        <span className="font-semibold">{order.status}</span>
                                    </div>
                                </div>
                            </div>

                            <table className="w-full text-xs border rounded-lg overflow-hidden mb-5">
                                <thead className="bg-slate-100 text-left">
                                    <tr>
                                        <th className="p-2.5">Item</th>
                                        <th className="p-2.5 text-center">Qty</th>
                                        <th className="p-2.5 text-right">Price</th>
                                        <th className="p-2.5 text-right">Total</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {(order.items || []).map((item) => (
                                        <tr key={item.id}>
                                            <td className="p-2.5 font-medium">{item.name}</td>
                                            <td className="p-2.5 text-center">{item.quantity}</td>
                                            <td className="p-2.5 text-right font-mono">
                                                ৳{item.unitPrice}
                                            </td>
                                            <td className="p-2.5 text-right font-mono font-semibold">
                                                ৳{item.total}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            <div className="flex justify-end">
                                <div className="w-60 space-y-1 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Subtotal:</span>
                                        <span className="font-mono">৳{order.subtotal}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Delivery Fee:</span>
                                        <span className="font-mono">৳{order.deliveryFee}</span>
                                    </div>
                                    {order.discount > 0 && (
                                        <div className="flex justify-between text-emerald-700">
                                            <span>Discount:</span>
                                            <span className="font-mono">-৳{order.discount}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between font-bold text-sm border-t pt-1.5">
                                        <span>Total:</span>
                                        <span className="font-mono">৳{order.total}</span>
                                    </div>
                                    {order.advancePayment > 0 && (
                                        <div className="flex justify-between text-emerald-700 font-semibold">
                                            <span>COD Payable:</span>
                                            <span className="font-mono">৳{codAmount}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default function BulkPrintPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
                </div>
            }
        >
            <BulkPrintContent />
        </Suspense>
    );
}

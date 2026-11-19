/* path: components/admin/OrderList.js */
"use client";

import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/admin/ui/FormElements";
import { Eye, Package } from "lucide-react";

export default function OrderList({ orders = [] }) {
    if (!orders || orders.length === 0) {
        return (
            <div className="p-12 text-center text-slate-400 text-xs">
                <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="font-semibold text-slate-600 text-sm">কোনো অর্ডার পাওয়া যায়নি</p>
            </div>
        );
    }

    const getStatusColor = (status) => {
        switch (status) {
            case "PENDING": return "bg-amber-50 text-amber-700 border-amber-200";
            case "CONFIRMED": return "bg-blue-50 text-blue-700 border-blue-200";
            case "SHIPPED": return "bg-indigo-50 text-indigo-700 border-indigo-200";
            case "DELIVERED": return "bg-emerald-50 text-emerald-700 border-emerald-200";
            case "CANCELLED": return "bg-rose-50 text-rose-700 border-rose-200";
            default: return "bg-slate-100 text-slate-700 border-slate-200";
        }
    };

    return (
        <div className="rounded-xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
                        <tr>
                            <th className="px-5 py-3">অর্ডার #</th>
                            <th className="px-5 py-3">গ্রাহক</th>
                            <th className="px-4 py-3">স্ট্যাটাস</th>
                            <th className="px-4 py-3">তারিখ</th>
                            <th className="px-4 py-3 text-right">মোট টাকা</th>
                            <th className="px-5 py-3 text-right">অ্যাকশন</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {orders.map((order) => (
                            <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                                <td className="px-5 py-3.5 font-semibold">
                                    <Link href={`/admin/orders/${order.id}`} className="text-emerald-700 hover:text-emerald-900 hover:underline font-mono">
                                        {order.orderNumber}
                                    </Link>
                                </td>
                                <td className="px-5 py-3.5">
                                    <div className="flex flex-col">
                                        <span className="font-semibold text-slate-900">{order.customerName || "গেস্ট গ্রাহক"}</span>
                                        <span className="text-[11px] text-slate-400 font-mono">{order.customerPhone || order.customerEmail}</span>
                                    </div>
                                </td>
                                <td className="px-4 py-3.5">
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusColor(order.status)}`}>
                                        {order.status}
                                    </span>
                                </td>
                                <td className="px-4 py-3.5 text-slate-500 tabular-nums">
                                    {new Date(order.createdAt).toLocaleDateString()}
                                </td>
                                <td className="px-4 py-3.5 font-bold text-slate-900 text-right tabular-nums">
                                    {formatPrice(order.total)}
                                </td>
                                <td className="px-5 py-3.5 text-right">
                                    <Link href={`/admin/orders/${order.id}`}>
                                        <Button size="sm" variant="secondary" className="gap-1 text-xs">
                                            <Eye className="w-3.5 h-3.5" /> View
                                        </Button>
                                    </Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

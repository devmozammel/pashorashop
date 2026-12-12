"use client";

import { useState, useEffect } from "react";
import { Search, ChevronLeft, ChevronRight, Inbox } from "lucide-react";

export default function DataTable({ columns, data = [], searchKey = "name", onSearch, onSelectionChange, renderMobileCard }) {
    const [searchTerm, setSearchTerm] = useState("");
    const itemsPerPage = 10;

    const keySlug = Array.isArray(searchKey) ? searchKey.join("_") : searchKey;
    const storageKey = typeof window !== "undefined"
        ? `datatable_page_${window.location.pathname}_${keySlug}`
        : "";

    const [currentPage, setCurrentPage] = useState(() => {
        if (typeof window !== "undefined") {
            const saved = sessionStorage.getItem(`datatable_page_${window.location.pathname}_${keySlug}`);
            return saved ? parseInt(saved, 10) : 1;
        }
        return 1;
    });

    const [selectedIds, setSelectedIds] = useState(new Set());

    // Save page index to session storage when changed
    useEffect(() => {
        if (storageKey) {
            sessionStorage.setItem(storageKey, currentPage);
        }
    }, [currentPage, storageKey]);

    // Notify parent on selection change
    useEffect(() => {
        if (onSelectionChange) {
            onSelectionChange(Array.from(selectedIds));
        }
    }, [selectedIds, onSelectionChange]);

    // Filter Logic
    const filteredData = (data || []).filter(item => {
        if (!searchTerm) return true;
        const term = searchTerm.toLowerCase();
        if (Array.isArray(searchKey)) {
            return searchKey.some(key => item[key] && String(item[key]).toLowerCase().includes(term));
        }
        const val = item[searchKey];
        return val && String(val).toLowerCase().includes(term);
    });

    // Pagination Logic
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    useEffect(() => {
        if (totalPages > 0 && currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [totalPages, currentPage]);

    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedData = filteredData.slice(startIndex, startIndex + itemsPerPage);

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            const allIds = new Set(filteredData.map(item => item.id));
            setSelectedIds(allIds);
        } else {
            setSelectedIds(new Set());
        }
    };

    const handleSelectRow = (id) => {
        const newSelected = new Set(selectedIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedIds(newSelected);
    };

    return (
        <div className="space-y-3.5">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="খুঁজুন (Search)..."
                        value={searchTerm}
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setCurrentPage(1);
                        }}
                        className="pl-9 pr-3 h-9 w-full rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 shadow-2xs transition placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                    />
                </div>
                <div className="text-xs text-slate-500 tabular-nums font-medium">
                    মোট {filteredData.length} টির মধ্যে {paginatedData.length} টি দেখানো হচ্ছে
                </div>
            </div>

            {/* Mobile Card View (when renderMobileCard is provided) */}
            {renderMobileCard && (
                <div className="md:hidden space-y-3">
                    {paginatedData.length > 0 ? (
                        paginatedData.map((row, rowIdx) => (
                            <div key={row.id || rowIdx}>
                                {renderMobileCard(row)}
                            </div>
                        ))
                    ) : (
                        <div className="rounded-xl border border-slate-200/90 bg-white px-4 py-12 text-center text-slate-400">
                            <Inbox className="w-8 h-8 mx-auto mb-2 opacity-30" />
                            <p className="font-semibold text-slate-600 text-sm">কোনো তথ্য পাওয়া যায়নি</p>
                            <p className="text-xs mt-0.5">অনুসন্ধানের কি-ওয়ার্ড পরিবর্তন করে দেখুন।</p>
                        </div>
                    )}
                </div>
            )}

            {/* Table Container */}
            <div className={`${renderMobileCard ? "hidden md:block" : ""} rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-xs`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50/80 text-slate-500 border-b border-slate-200/80 uppercase tracking-wider text-[11px] font-semibold">
                            <tr>
                                {onSelectionChange && (
                                    <th className="px-4 py-3 w-10 text-center">
                                        <input
                                            type="checkbox"
                                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                            checked={filteredData.length > 0 && selectedIds.size === filteredData.length}
                                            onChange={handleSelectAll}
                                        />
                                    </th>
                                )}
                                {columns.map((col, idx) => (
                                    <th key={idx} className="px-4 py-3">
                                        {col.header}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {paginatedData.length > 0 ? (
                                paginatedData.map((row, rowIdx) => {
                                    const isSelected = selectedIds.has(row.id);
                                    return (
                                        <tr 
                                            key={row.id || rowIdx} 
                                            className={`hover:bg-slate-50/80 transition-colors ${isSelected ? "bg-emerald-50/30" : ""}`}
                                        >
                                            {onSelectionChange && (
                                                <td className="px-4 py-3 text-center align-middle">
                                                    <input
                                                        type="checkbox"
                                                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                                        checked={isSelected}
                                                        onChange={() => handleSelectRow(row.id)}
                                                    />
                                                </td>
                                            )}
                                            {columns.map((col, colIdx) => (
                                                <td key={colIdx} className="px-4 py-3 align-middle text-slate-700">
                                                    {col.accessor ? row[col.accessor] : col.cell(row)}
                                                </td>
                                            ))}
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={columns.length + (onSelectionChange ? 1 : 0)} className="px-4 py-16 text-center text-slate-400">
                                        <Inbox className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                        <p className="font-semibold text-slate-600 text-sm">কোনো তথ্য পাওয়া যায়নি</p>
                                        <p className="text-xs mt-0.5">অনুসন্ধানের কি-ওয়ার্ড পরিবর্তন করে দেখুন।</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-1.5 pt-2">
                    <button
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="w-8 h-8 flex items-center justify-center border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50 transition bg-white shadow-2xs"
                    >
                        <ChevronLeft className="h-4 w-4 text-slate-600" />
                    </button>
                    <div className="flex flex-wrap justify-center items-center gap-1">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                            <button
                                key={p}
                                onClick={() => setCurrentPage(p)}
                                className={`w-8 h-8 rounded-lg text-xs font-semibold transition ${
                                    p === currentPage 
                                        ? "bg-emerald-600 text-white shadow-xs" 
                                        : "border border-slate-200 hover:bg-slate-50 text-slate-600 bg-white"
                                }`}
                            >
                                {p}
                            </button>
                        ))}
                    </div>
                    <button
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="w-8 h-8 flex items-center justify-center border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50 transition bg-white shadow-2xs"
                    >
                        <ChevronRight className="h-4 w-4 text-slate-600" />
                    </button>
                </div>
            )}
        </div>
    );
}

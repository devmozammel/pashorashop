"use client";

import { cn } from "@/lib/utils";

export function Button({ className, variant = "primary", size = "default", ...props }) {
    const variants = {
        primary: "bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.98] shadow-2xs font-semibold",
        secondary: "bg-white text-slate-800 border border-slate-200/90 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] shadow-2xs font-medium",
        danger: "bg-rose-600 text-white hover:bg-rose-700 active:scale-[0.98] shadow-2xs font-semibold",
        ghost: "hover:bg-slate-100 text-slate-600 hover:text-slate-900 active:scale-[0.98] font-medium"
    };

    const sizes = {
        sm: "px-2.5 py-1.5 text-xs rounded-lg",
        default: "px-3.5 py-2 text-xs sm:text-sm rounded-lg",
        icon: "p-2 rounded-lg"
    };

    return (
        <button
            className={cn("inline-flex items-center justify-center transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none select-none", variants[variant], sizes[size], className)}
            {...props}
        />
    );
}

export function Input({ className, label, error, ...props }) {
    return (
        <div className="space-y-1.5">
            {label && <label className="text-xs font-semibold text-slate-700">{label}</label>}
            <input
                className={cn("flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 transition shadow-2xs", className, error && "border-rose-500 focus:ring-rose-500/20 focus:border-rose-600")}
                {...props}
            />
            {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>
    );
}

export function Select({ className, label, options = [], ...props }) {
    return (
        <div className="space-y-1.5">
            {label && <label className="text-xs font-semibold text-slate-700">{label}</label>}
            <select
                className={cn("flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 transition shadow-2xs", className)}
                {...props}
            >
                {options.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
            </select>
        </div>
    );
}

export function Badge({ children, variant = "default" }) {
    const variants = {
        default: "bg-slate-100 text-slate-800 border-slate-200",
        success: "bg-emerald-50 text-emerald-800 border-emerald-200",
        warning: "bg-amber-50 text-amber-800 border-amber-200",
        danger: "bg-rose-50 text-rose-800 border-rose-200"
    };

    return (
        <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold border", variants[variant])}>
            {children}
        </span>
    );
}

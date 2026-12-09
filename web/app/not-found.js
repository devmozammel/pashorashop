import Link from "next/link";
import { Home, ShoppingBag, Flame, Search } from "lucide-react";

export default function NotFound() {
    return (
        <div className="min-h-[75vh] bg-[#fafbfc] flex items-center justify-center px-4 py-16">
            <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200/90 shadow-[0_20px_50px_rgba(0,0,0,0.05)] p-8 sm:p-10 text-center space-y-6">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-black text-3xl">
                    404
                </div>

                <div className="space-y-2">
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                        দুঃখিত, এই পেজটি খুঁজে পাওয়া যায়নি!
                    </h1>
                    <p className="text-sm text-slate-600 leading-relaxed">
                        আপনি যে লিংকে এসেছেন সেটি হয়তো পরিবর্তন হয়েছে বা পণ্যটি বর্তমানে স্টকে নেই। নিচের বাটনগুলো থেকে আমাদের জনপ্রিয় পণ্যগুলো দেখতে পারেন।
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                    <Link
                        href="/"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md shadow-emerald-600/20 transition"
                    >
                        <Home className="w-4 h-4" />
                        <span>হোমপেজে যান</span>
                    </Link>

                    <Link
                        href="/shop"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm px-6 py-3 rounded-xl transition"
                    >
                        <ShoppingBag className="w-4 h-4 text-emerald-600" />
                        <span>সব পণ্য দেখুন</span>
                    </Link>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-600">
                    <Link href="/lp/top-deals" className="inline-flex items-center gap-1 text-rose-600 hover:underline">
                        <Flame className="w-3.5 h-3.5" />
                        সেরা ৫টি হট ডিল
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/flash-sale" className="hover:text-emerald-700 hover:underline">
                        ফ্ল্যাশ সেল
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/track" className="inline-flex items-center gap-1 hover:text-emerald-700 hover:underline">
                        <Search className="w-3.5 h-3.5" />
                        অর্ডার ট্র্যাক করুন
                    </Link>
                </div>
            </div>
        </div>
    );
}

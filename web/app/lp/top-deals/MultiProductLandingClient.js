"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { 
    CheckCircle2, 
    ShieldCheck, 
    Truck, 
    RotateCcw, 
    Banknote, 
    Sparkles, 
    Phone, 
    ShoppingBag, 
    ChevronDown, 
    ChevronUp,
    Plus, 
    Minus, 
    Trash2, 
    Star, 
    Check, 
    Wrench,
    Flame,
    Zap,
    Gift,
    HelpCircle,
    ArrowDown,
    ExternalLink
} from "lucide-react";
import { formatPrice } from "@/lib/utils";

export default function MultiProductLandingClient({
    products = [],
    settings = {},
    siteName = "Pashora Shop",
    waNumber = "8801620778044"
}) {
    // 1. Initial Selection: Select the first product by default, others unselected
    const [selectedMap, setSelectedMap] = useState(() => {
        const initial = {};
        products.forEach((p, index) => {
            initial[p.id] = {
                selected: index === 0, // 1st product selected by default
                qty: 1,
                activeImgIndex: 0
            };
        });
        return initial;
    });

    // Active image preview tracker per product
    const [activeImages, setActiveImages] = useState(() => {
        const initial = {};
        products.forEach((p) => {
            initial[p.id] = 0;
        });
        return initial;
    });

    // Accordion state for description expansion
    const [expandedDesc, setExpandedDesc] = useState({});

    // Form inputs
    const [form, setForm] = useState({
        name: "",
        phone: "",
        address: "",
        area: "inside", // "inside" | "outside"
        note: ""
    });

    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [orderSuccess, setOrderSuccess] = useState(null); // stores order details on success
    const [hasInitiatedCheckout, setHasInitiatedCheckout] = useState(false);

    // Delivery fees
    const insideFee = Number(settings.shipping_fee_inside || "70");
    const outsideFee = Number(settings.shipping_fee_outside || "130");
    const deliveryFee = form.area === "inside" ? insideFee : outsideFee;

    // Toggle product selection
    const toggleProduct = (productId) => {
        setSelectedMap((prev) => {
            const current = prev[productId] || { selected: false, qty: 1 };
            return {
                ...prev,
                [productId]: {
                    ...current,
                    selected: !current.selected,
                    qty: current.qty > 0 ? current.qty : 1
                }
            };
        });
    };

    // Change quantity
    const updateQty = (productId, delta) => {
        setSelectedMap((prev) => {
            const current = prev[productId] || { selected: true, qty: 1 };
            const newQty = Math.max(1, (current.qty || 1) + delta);
            return {
                ...prev,
                [productId]: {
                    ...current,
                    selected: true,
                    qty: newQty
                }
            };
        });
    };

    // Quick select all 5 products (Combo offer)
    const selectAllProducts = () => {
        setSelectedMap((prev) => {
            const next = { ...prev };
            products.forEach((p) => {
                next[p.id] = {
                    ...(next[p.id] || {}),
                    selected: true,
                    qty: next[p.id]?.qty || 1
                };
            });
            return next;
        });
    };

    // Clear all
    const clearAllSelection = () => {
        setSelectedMap((prev) => {
            const next = { ...prev };
            products.forEach((p) => {
                next[p.id] = {
                    ...(next[p.id] || {}),
                    selected: false,
                    qty: 1
                };
            });
            return next;
        });
    };

    // Calculated selected items
    const selectedItems = useMemo(() => {
        return products
            .filter((p) => selectedMap[p.id]?.selected)
            .map((p) => {
                const qty = selectedMap[p.id]?.qty || 1;
                const effectivePrice = Number(p.salePrice ?? p.discountPrice ?? p.price ?? 0);
                const regularPrice = Number(p.price ?? effectivePrice);
                return {
                    ...p,
                    qty,
                    effectivePrice,
                    regularPrice,
                    lineTotal: effectivePrice * qty,
                    lineSavings: (regularPrice - effectivePrice) * qty
                };
            });
    }, [products, selectedMap]);

    const totalItemsCount = useMemo(() => {
        return selectedItems.reduce((sum, item) => sum + item.qty, 0);
    }, [selectedItems]);

    const subtotal = useMemo(() => {
        return selectedItems.reduce((sum, item) => sum + item.lineTotal, 0);
    }, [selectedItems]);

    const totalSavings = useMemo(() => {
        return selectedItems.reduce((sum, item) => sum + item.lineSavings, 0);
    }, [selectedItems]);

    const grandTotal = subtotal + deliveryFee;

    // Track InitiateCheckout once when customer starts typing
    const handleFormFocus = () => {
        if (!hasInitiatedCheckout && selectedItems.length > 0) {
            setHasInitiatedCheckout(true);
            try {
                import("@/lib/ttpixel").then((tt) => {
                    tt.event("InitiateCheckout", {
                        contents: selectedItems.map((item) => ({
                            content_id: item.id,
                            content_name: item.name,
                            quantity: item.qty,
                            price: item.effectivePrice
                        })),
                        value: grandTotal,
                        currency: "BDT"
                    });
                }).catch(() => {});

                import("@/lib/fpixel").then((fb) => {
                    fb.event("InitiateCheckout", {
                        content_ids: selectedItems.map((i) => i.id),
                        content_type: "product",
                        value: grandTotal,
                        currency: "BDT"
                    });
                }).catch(() => {});
            } catch (_) {}
        }
    };

    // Validation
    const validate = () => {
        const e = {};
        if (selectedItems.length === 0) {
            e.general = "অনুগ্রহ করে কমপক্ষে ১টি প্রোডাক্ট সিলেক্ট করুন!";
        }
        if (!form.name.trim()) {
            e.name = "আপনার সম্পূর্ণ নাম লিখুন";
        }
        const cleanPhone = form.phone.replace(/\D/g, "");
        if (!cleanPhone || cleanPhone.length !== 11 || !cleanPhone.startsWith("01")) {
            e.phone = "সঠিক ১১-সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)";
        }
        if (!form.address.trim()) {
            e.address = "সম্পূর্ণ ডেলিভারি ঠিকানা লিখুন (রোড, বাড়ি বা এলাকা ও জেলা)";
        }
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    // Form submit
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;
        setIsSubmitting(true);

        const cleanPhone = form.phone.replace(/\D/g, "");
        const nameParts = form.name.trim().split(" ");
        const firstName = nameParts[0] || "Customer";
        const lastName = nameParts.slice(1).join(" ") || ".";

        try {
            const checkoutPayload = {
                items: selectedItems.map((item) => ({
                    product: {
                        id: item.id,
                        name: item.name,
                        price: item.effectivePrice > 0 ? item.effectivePrice : 1,
                        salePrice: item.effectivePrice > 0 ? item.effectivePrice : null
                    },
                    quantity: item.qty
                })),
                customer: {
                    firstName,
                    lastName,
                    phone: cleanPhone,
                    address: form.address.trim() + (form.note ? ` (নোট: ${form.note.trim()})` : ""),
                    city: form.area === "inside" ? "Dhaka" : "Outside Dhaka",
                    shippingArea: form.area,
                    paymentMethod: "COD"
                },
                shippingCost: deliveryFee
            };

            const res = await fetch("/api/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(checkoutPayload)
            });

            const data = await res.json();

            if (data?.success && data?.orderNumber) {
                const orderNum = data.orderNumber;

                // Fire Tracking
                try {
                    import("@/lib/ttpixel").then((tt) => {
                        const ttPayload = {
                            content_id: orderNum,
                            value: grandTotal,
                            currency: "BDT",
                            content_type: "product",
                            contents: selectedItems.map((item) => ({
                                content_id: item.id,
                                content_type: "product",
                                content_name: item.name,
                                quantity: item.qty,
                                price: item.effectivePrice
                            }))
                        };
                        tt.event("CompletePayment", ttPayload);
                        tt.event("PlaceAnOrder", ttPayload);
                        tt.event("CompleteRegistration", {
                            content_id: orderNum,
                            value: grandTotal,
                            currency: "BDT"
                        });
                    }).catch(() => {});

                    import("@/lib/fpixel").then((fb) => {
                        fb.event("Purchase", {
                            content_type: "product",
                            content_ids: selectedItems.map((i) => i.id),
                            value: grandTotal,
                            currency: "BDT"
                        });
                    }).catch(() => {});
                } catch (_) {}

                // Trigger Confetti
                try {
                    import("canvas-confetti").then((m) => {
                        const confetti = m.default;
                        confetti({
                            particleCount: 100,
                            spread: 70,
                            origin: { y: 0.6 }
                        });
                    }).catch(() => {});
                } catch (_) {}

                setOrderSuccess({
                    orderNumber: orderNum,
                    items: selectedItems,
                    customer: { ...form, phone: cleanPhone },
                    subtotal,
                    deliveryFee,
                    grandTotal
                });
            } else {
                setErrors({ general: data?.error || "অর্ডার সম্পন্ন করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।" });
            }
        } catch (err) {
            console.error("Checkout submission failed", err);
            setErrors({ general: "নেটওয়ার্ক সমস্যার কারণে অর্ডার নেওয়া যায়নি। অনুগ্রহ করে একটু পর আবার চেষ্টা করুন।" });
        } finally {
            setIsSubmitting(false);
        }
    };

    // Pre-filled WhatsApp message
    const getWhatsAppUrl = () => {
        if (!orderSuccess) return `https://wa.me/${waNumber}`;
        const itemsList = orderSuccess.items
            .map((item, idx) => `${idx + 1}. ${item.name} (${item.qty} টি) - ৳${item.lineTotal}`)
            .join("%0A");

        const text = `আসসালামু আলাইকুম Pashora Shop!%0A` +
            `আমি একটি নতুন অর্ডার করেছি।%0A%0A` +
            `📋 *অর্ডার নম্বর:* ${orderSuccess.orderNumber}%0A` +
            `📦 *পণ্যসমূহ:*%0A${itemsList}%0A%0A` +
            `🚚 ডেলিভারি চার্জ: ৳${orderSuccess.deliveryFee} (${orderSuccess.customer.area === "inside" ? "ঢাকা সিটি" : "ঢাকার বাইরে"})%0A` +
            `💰 *সর্বমোট মূল্য:* ৳${orderSuccess.grandTotal} (ক্যাশ অন ডেলিভারি)%0A%0A` +
            `👤 *গ্রাহকের নাম:* ${orderSuccess.customer.name}%0A` +
            `📱 *মোবাইল:* ${orderSuccess.customer.phone}%0A` +
            `📍 *ঠিকানা:* ${orderSuccess.customer.address}%0A%0A` +
            `দয়া করে আমার অর্ডারটি দ্রুত কনফার্ম করে পাঠিয়ে দিন। ধন্যবাদ!`;

        return `https://wa.me/${waNumber}?text=${text}`;
    };

    // Scroll smoothly to order form
    const scrollToOrderForm = () => {
        const el = document.getElementById("order-section");
        if (el) {
            el.scrollIntoView({ behavior: "smooth" });
        }
    };

    return (
        <div className="min-h-screen bg-[#fafbfc] text-slate-900 overflow-x-hidden font-['Hind_Siliguri','Inter',sans-serif]">
            
            {/* ══ 1. TOP ANNOUNCEMENT BANNER ══ */}
            <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white py-2.5 px-4 text-xs font-semibold text-center border-b border-emerald-900/40">
                <div className="max-w-6xl mx-auto flex items-center justify-center gap-3 sm:gap-6 flex-wrap text-[11px] sm:text-xs">
                    <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                        <Flame className="w-3.5 h-3.5 text-rose-500 fill-rose-500 animate-pulse" />
                        সেরা ৫টি গ্যাজেট ধামাকা মেগা অফার
                    </span>
                    <span className="hidden sm:inline text-slate-600">•</span>
                    <span className="flex items-center gap-1 text-amber-300">
                        <Banknote className="w-3.5 h-3.5" />
                        ক্যাশ অন ডেলিভারি সুবিধা (পণ্য দেখে মূল্য পরিশোধ)
                    </span>
                    <span className="hidden sm:inline text-slate-600">•</span>
                    <span className="flex items-center gap-1 text-emerald-300 font-bold">
                        <Truck className="w-3.5 h-3.5" />
                        সারাদেশে দ্রুততম হোম ডেলিভারি
                    </span>
                </div>
            </div>

            {/* ══ 2. NAVBAR ══ */}
            <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_2px_15px_rgba(0,0,0,0.03)]">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-3.5 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2.5 group">
                        <Image
                            src="/logo.png"
                            alt={siteName || "Pashora Shop"}
                            width={42}
                            height={42}
                            className="w-9 h-9 sm:w-10 sm:h-10 object-contain rounded-xl border border-slate-200/80 group-hover:scale-105 transition-transform"
                            priority
                        />
                        <div className="flex flex-col">
                            <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900 group-hover:text-emerald-600 transition-colors">
                                {siteName || "Pashora Shop"}
                            </span>
                            <span className="text-[10px] text-slate-500 -mt-1 font-medium hidden sm:inline">
                                বিশ্বস্ত প্রিমিয়াম অনলাইন শপ
                            </span>
                        </div>
                    </Link>

                    <div className="flex items-center gap-2.5 sm:gap-4">
                        <a 
                            href={`https://wa.me/${waNumber}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 px-3 py-2 rounded-xl transition-all border border-slate-200"
                        >
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="hidden xs:inline">হোয়াটসঅ্যাপ হেল্পলাইন</span>
                        </a>
                        <button
                            onClick={scrollToOrderForm}
                            className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm px-4 sm:px-5 py-2.5 rounded-xl transition-all shadow-md shadow-emerald-600/25 active:scale-95"
                        >
                            <ShoppingBag className="w-4 h-4" />
                            <span>অর্ডার করুন</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* ══ 3. HERO SHOWCASE & VALUE PROPOSITION ══ */}
            <section className="relative pt-8 sm:pt-12 pb-12 sm:pb-16 bg-gradient-to-b from-emerald-50/50 via-teal-50/20 to-transparent border-b border-slate-100">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    
                    {/* Urgency Pill */}
                    <div className="inline-flex items-center gap-2 bg-rose-100/90 text-rose-800 border border-rose-200 px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold shadow-xs mb-4 animate-bounce">
                        <Sparkles className="w-4 h-4 text-rose-600" />
                        <span>লিমিটেড স্টক মেগা ডিল — প্রতিটি পণ্যে বিশাল ছাড়!</span>
                    </div>

                    <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-tight sm:leading-snug">
                        সেরা ৫টি ট্রেন্ডিং গ্যাজেট কালেকশন
                    </h1>
                    <p className="text-slate-600 text-sm sm:text-base max-w-2xl mx-auto mt-3 leading-relaxed">
                        আপনার পছন্দের যেকোনো পণ্য সিলেক্ট করুন অথবা সবগুলো একসাথে অর্ডার করে জিতে নিন বিশেষ কম্বো ছাড়। ১০০% অরিজিনাল কোয়ালিটি ও ক্যাশ অন ডেলিভারি সুবিধা!
                    </p>

                    {/* Quick Action Buttons */}
                    <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-6">
                        <button
                            onClick={selectAllProducts}
                            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-md shadow-emerald-600/25 transition-all hover:scale-105 active:scale-95"
                        >
                            <Gift className="w-4 h-4" />
                            <span>সবগুলো একসাথে নিন (স্পেশাল কম্বো)</span>
                        </button>
                        <button
                            onClick={scrollToOrderForm}
                            className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl border border-slate-300 shadow-xs transition-all"
                        >
                            <ArrowDown className="w-4 h-4 text-emerald-600" />
                            <span>অর্ডার ফর্মে যান</span>
                        </button>
                    </div>

                    {/* 4 Feature Badges */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-4xl mx-auto mt-10">
                        <div className="bg-white/80 backdrop-blur-sm border border-slate-200/80 rounded-2xl p-3 sm:p-4 text-left shadow-xs flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                <Banknote className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">ক্যাশ অন ডেলিভারি</h4>
                                <p className="text-[11px] text-slate-500">পণ্য হাতে পেয়ে টাকা দিন</p>
                            </div>
                        </div>

                        <div className="bg-white/80 backdrop-blur-sm border border-slate-200/80 rounded-2xl p-3 sm:p-4 text-left shadow-xs flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                                <ShieldCheck className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">১০০% আসল পণ্য</h4>
                                <p className="text-[11px] text-slate-500">অরিজিনাল কোয়ালিটি নিশ্চয়তা</p>
                            </div>
                        </div>

                        <div className="bg-white/80 backdrop-blur-sm border border-slate-200/80 rounded-2xl p-3 sm:p-4 text-left shadow-xs flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                                <Truck className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">ফাস্ট হোম ডেলিভারি</h4>
                                <p className="text-[11px] text-slate-500">সারাদেশে দ্রুততম সময়ে</p>
                            </div>
                        </div>

                        <div className="bg-white/80 backdrop-blur-sm border border-slate-200/80 rounded-2xl p-3 sm:p-4 text-left shadow-xs flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                                <Wrench className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">ওয়ারেন্টি / সার্ভিস</h4>
                                <p className="text-[11px] text-slate-500">প্রযোজ্য ক্ষেত্রে সুবিধা</p>
                            </div>
                        </div>
                    </div>

                </div>
            </section>

            {/* ══ 4. PRODUCTS LIST / SHOWCASE SECTION ══ */}
            <section className="py-12 sm:py-16 bg-[#f8fafc]">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                        <div>
                            <span className="inline-flex items-center gap-1.5 text-xs font-black tracking-wider uppercase text-emerald-700 bg-emerald-100/80 px-3 py-1 rounded-full mb-2">
                                <Zap className="w-3.5 h-3.5 fill-emerald-600" />
                                হট ডিল কালেকশন
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                                যেকোনো পণ্য সিলেক্ট করুন ও অর্ডার দিন
                            </h2>
                            <p className="text-slate-600 text-xs sm:text-sm mt-1">
                                প্রতিটি কার্ডে ক্লিক করে সহজেই পণ্য যোগ করুন এবং পরিমাণ নির্ধারণ করুন।
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={selectAllProducts}
                                className="text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-xl transition-colors"
                            >
                                ✓ সব ৫টি সিলেক্ট করুন
                            </button>
                            <button
                                onClick={clearAllSelection}
                                className="text-xs font-medium text-slate-500 hover:text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 px-3 py-2 rounded-xl transition-colors"
                            >
                                ক্লিয়ার
                            </button>
                        </div>
                    </div>

                    {/* Product Cards Stack */}
                    <div className="space-y-6 sm:space-y-8">
                        {products.map((p, index) => {
                            const isSelected = !!selectedMap[p.id]?.selected;
                            const qty = selectedMap[p.id]?.qty || 1;
                            const effectivePrice = Number(p.salePrice ?? p.discountPrice ?? p.price ?? 0);
                            const regularPrice = Number(p.price ?? effectivePrice);
                            const discountPercent = regularPrice > effectivePrice
                                ? Math.round(((regularPrice - effectivePrice) / regularPrice) * 100)
                                : null;
                            const savingsAmount = (regularPrice - effectivePrice) * qty;

                            // Image list
                            const imgList = (p.productImages && p.productImages.length > 0)
                                ? p.productImages.map((i) => i.url)
                                : Array.isArray(p.images) ? p.images : [];
                            if (imgList.length === 0 && p.image) imgList.push(p.image);
                            const activeImgIdx = activeImages[p.id] || 0;
                            const currentImg = imgList[activeImgIdx] || imgList[0] || "/placeholder.png";

                            // Curated Highlights based on product slug/name
                            const getHighlights = () => {
                                if (p.slug.includes("kettle") || p.slug.includes("water-heater")) {
                                    return [
                                        "🎒 ফোল্ডেবল ও কমপ্যাক্ট ডিজাইন — ব্যাগে একদম অল্প জায়গায় রাখা যায়",
                                        "⚡ মাত্র কয়েক মিনিটে পানি গরম — ৬০০ ওয়াট ফাস্ট হিটিং",
                                        "🛡️ ফুড-গ্রেড প্রিমিয়াম সিলিকন বডি (স্বাস্থ্যসম্মত ও গন্ধমুক্ত)",
                                        "☕ চা, কফি, নুডলস বা শিশুর দুধ তৈরির জন্য অপরিহার্য"
                                    ];
                                }
                                if (p.slug.includes("2in1-premium-earbuds")) {
                                    return [
                                        "🎁 ১টি কেসে মোট ৪টি ইয়ারবাড (২ জোড়া) — একসাথে দুজন শুনতে পারবেন",
                                        "📶 লেটেস্ট Bluetooth 6.0 ও ক্রিস্টাল ক্লিয়ার স্টেরিও কলিং",
                                        "🔋 300mAh ফাস্ট টাইপ-সি চার্জিং কেস ও ওয়াটারপ্রুফ ডিজাইন",
                                        "📱 অ্যান্ড্রয়েড, আইফোন ও ল্যাপটপ ১০০% সাপোর্টেড"
                                    ];
                                }
                                if (p.slug.includes("300-hour-unigar") || p.slug.includes("necband")) {
                                    return [
                                        "🔋 সিঙ্গেল চার্জে অবিশ্বাস্য ৩০০ ঘণ্টা মিউজিক ও কল ব্যাকআপ!",
                                        "🎙️ ৪ ধরনের মজাদার ভয়েস চেঞ্জ (Voice Morphing) সুবিধা",
                                        "🧲 স্মার্ট ম্যাগনেটিক কানেকশনে অটো অন/অফ প্রযুক্তি",
                                        "📳 কল আসলে ভাইব্রেশন অ্যালার্ট ও পাওয়ারফুল ডিপ বেস"
                                    ];
                                }
                                if (p.slug.includes("sunford") || p.slug.includes("light")) {
                                    return [
                                        "🔦 60,000mAh দীর্ঘস্থায়ী রিচার্জেবল পাওয়ারফুল ব্যাটারি",
                                        "💡 হাই-পাওয়ার আল্ট্রা ব্রাইট লং রেঞ্জ ফোকাস এলইডি আলো",
                                        "⚡ লোডশেডিং, ক্যাম্পিং, ভ্রমণ ও নাইট সিকিউরিটির সেরা সঙ্গী",
                                        "🌧️ হেভি-ডিউটি ওয়াটার ও ড্রপ রেজিস্ট্যান্ট শক্ত মেটাল বডি"
                                    ];
                                }
                                if (p.slug.includes("b72")) {
                                    return [
                                        "📊 রিয়েল-টাইম স্মার্ট ডিজিটাল LED ব্যাটারি পার্সেন্টেজ ডিসপ্লে",
                                        "🎧 স্টুডিও গ্রেড ডিপ বেস ও সুপার ক্লিয়ার অডিও আউটপুট",
                                        "🔋 চার্জিং কেসসহ সর্বমোট ৩০ ঘণ্টা নন-স্টপ ব্যাটারি ব্যাকআপ",
                                        "💦 IPX4 সোয়েটপ্রুফ ও আরামদায়ক এর্গোনমিক ইন-ইয়ার ফিট"
                                    ];
                                }
                                return [
                                    "১০০% অরিজিনাল ও অথেন্টিক প্রোডাক্টের নিশ্চয়তা",
                                    "উচ্চমানের পারফরম্যান্স ও দীর্ঘস্থায়ী কোয়ালিটি",
                                    "ক্যাশ অন ডেলিভারি ও দ্রুততম হোম ডেলিভারি সুবিধা"
                                ];
                            };

                            const highlights = getHighlights();

                            return (
                                <div
                                    key={p.id}
                                    id={`product-${p.id}`}
                                    className={`relative bg-white rounded-3xl border-2 transition-all duration-300 overflow-hidden shadow-sm hover:shadow-lg ${
                                        isSelected 
                                            ? "border-emerald-500 ring-4 ring-emerald-500/10 shadow-emerald-500/10" 
                                            : "border-slate-200/90 hover:border-slate-300"
                                    }`}
                                >
                                    {/* Selected Badge */}
                                    {isSelected && (
                                        <div className="absolute top-4 right-4 z-20 bg-emerald-600 text-white text-xs font-black px-3 py-1.5 rounded-full shadow-md flex items-center gap-1.5 animate-in fade-in">
                                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                                            <span>সিলেক্টেড</span>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-7">
                                        
                                        {/* ── Column 1: Image & Gallery (Cols: 4) ── */}
                                        <div className="lg:col-span-4 flex flex-col items-center">
                                            <div className="relative w-full aspect-square max-w-[280px] sm:max-w-[320px] bg-slate-50 rounded-2xl border border-slate-200/80 overflow-hidden group">
                                                {/* Discount Pill */}
                                                {discountPercent && (
                                                    <span className="absolute top-3 left-3 z-10 bg-rose-600 text-white font-black text-xs px-2.5 py-1 rounded-lg shadow-sm">
                                                        -{discountPercent}% OFF
                                                    </span>
                                                )}
                                                
                                                <Image
                                                    src={currentImg}
                                                    alt={p.name}
                                                    fill
                                                    sizes="(max-width: 768px) 100vw, 320px"
                                                    className="object-contain p-3 transition-transform duration-300 group-hover:scale-105"
                                                />
                                            </div>

                                            {/* Thumbnail Swatches (if multiple images) */}
                                            {imgList.length > 1 && (
                                                <div className="flex items-center gap-2 mt-3 overflow-x-auto py-1 max-w-full">
                                                    {imgList.map((thumbUrl, tIdx) => (
                                                        <button
                                                            key={tIdx}
                                                            type="button"
                                                            onClick={() => setActiveImages(prev => ({ ...prev, [p.id]: tIdx }))}
                                                            className={`relative w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                                                                activeImgIdx === tIdx 
                                                                    ? "border-emerald-600 scale-105 shadow-sm" 
                                                                    : "border-slate-200 opacity-70 hover:opacity-100"
                                                            }`}
                                                        >
                                                            <Image
                                                                src={thumbUrl}
                                                                alt=""
                                                                fill
                                                                sizes="48px"
                                                                className="object-contain p-0.5"
                                                            />
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        {/* ── Column 2: Details & Highlights (Cols: 5) ── */}
                                        <div className="lg:col-span-5 flex flex-col justify-between">
                                            <div>
                                                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 uppercase tracking-wider mb-1.5">
                                                    <span>প্যাকেজ #{index + 1}</span>
                                                    <span>•</span>
                                                    <span className="text-slate-500 font-semibold">স্টকে আছে</span>
                                                </div>

                                                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                                                    {p.name}
                                                </h3>

                                                {/* Price Banner */}
                                                <div className="flex items-baseline gap-3 my-3">
                                                    <span className="text-2xl sm:text-3xl font-black text-emerald-600">
                                                        {formatPrice(effectivePrice)}
                                                    </span>
                                                    {regularPrice > effectivePrice && (
                                                        <span className="text-sm sm:text-base text-slate-400 line-through font-semibold">
                                                            {formatPrice(regularPrice)}
                                                        </span>
                                                    )}
                                                    {discountPercent && (
                                                        <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                                                            সেভ ৳{regularPrice - effectivePrice}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Bullet Highlights */}
                                                <div className="space-y-2 mt-4 text-xs sm:text-sm text-slate-700">
                                                    {highlights.map((point, ptIdx) => (
                                                        <div key={ptIdx} className="flex items-start gap-2">
                                                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                                            <span className="leading-snug">{point}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Expandable Description Drawer */}
                                            {p.description && (
                                                <div className="mt-4 pt-3 border-t border-slate-100">
                                                    <button
                                                        type="button"
                                                        onClick={() => setExpandedDesc(prev => ({ ...prev, [p.id]: !prev[p.id] }))}
                                                        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 transition-colors"
                                                    >
                                                        <span>{expandedDesc[p.id] ? "সংক্ষিপ্ত বিবরণ লুকান" : "বিস্তারিত বিবরণ ও ফিচার দেখুন"}</span>
                                                        {expandedDesc[p.id] ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                                    </button>

                                                    {expandedDesc[p.id] && (
                                                        <div className="mt-2.5 p-3.5 bg-slate-50 rounded-xl text-xs text-slate-600 leading-relaxed max-h-56 overflow-y-auto border border-slate-200/60 animate-in fade-in">
                                                            <div 
                                                                className="prose prose-xs max-w-none space-y-1.5"
                                                                dangerouslySetInnerHTML={{ __html: p.description }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* ── Column 3: Selection & Quantity Controls (Cols: 3) ── */}
                                        <div className="lg:col-span-3 flex flex-col justify-center items-stretch lg:border-l lg:border-slate-100 lg:pl-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                                            
                                            <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/70 space-y-3.5 text-center">
                                                
                                                {/* Select / Deselect Button */}
                                                <button
                                                    type="button"
                                                    onClick={() => toggleProduct(p.id)}
                                                    className={`w-full py-3 px-4 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition-all shadow-sm ${
                                                        isSelected
                                                            ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 active:scale-95"
                                                            : "bg-white hover:bg-slate-100 text-slate-800 border-2 border-slate-300 hover:border-emerald-500"
                                                    }`}
                                                >
                                                    {isSelected ? (
                                                        <>
                                                            <CheckCircle2 className="w-4 h-4 text-white" />
                                                            <span>সিলেক্ট করা হয়েছে</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Plus className="w-4 h-4 text-emerald-600" />
                                                            <span>এই প্রোডাক্টটি নিব</span>
                                                        </>
                                                    )}
                                                </button>

                                                {/* Quantity Selector (Active only when selected) */}
                                                {isSelected && (
                                                    <div className="pt-2 border-t border-slate-200/80 space-y-2">
                                                        <div className="text-[11px] font-bold text-slate-500">
                                                            পরিমাণ (Quantity):
                                                        </div>
                                                        <div className="flex items-center justify-center gap-3">
                                                            <button
                                                                type="button"
                                                                onClick={() => updateQty(p.id, -1)}
                                                                className="w-8 h-8 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700 active:scale-90"
                                                            >
                                                                <Minus className="w-3.5 h-3.5" />
                                                            </button>
                                                            <span className="font-black text-base text-slate-900 w-8 text-center">
                                                                {qty}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => updateQty(p.id, 1)}
                                                                className="w-8 h-8 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700 active:scale-90"
                                                            >
                                                                <Plus className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>

                                                        {/* Line Item Total */}
                                                        <div className="text-xs text-slate-600 pt-1">
                                                            মোট: <span className="font-extrabold text-emerald-700">{formatPrice(effectivePrice * qty)}</span>
                                                        </div>
                                                    </div>
                                                )}

                                            </div>

                                        </div>

                                    </div>
                                </div>
                            );
                        })}
                    </div>

                </div>
            </section>

            {/* ══ 5. 1-STEP ORDER SECTION (REFERENCE MATCH & HIGH CONVERSION) ══ */}
            <section id="order-section" className="py-14 sm:py-20 bg-white border-t border-slate-200/80 relative">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    
                    {/* Header */}
                    <div className="text-center mb-10">
                        <span className="inline-flex items-center gap-1.5 text-xs font-black tracking-widest uppercase bg-emerald-100 text-emerald-800 px-4 py-1.5 rounded-full mb-3">
                            <Sparkles className="w-3.5 h-3.5" />
                            সহজ ১-স্টেপ ক্যাশ অন ডেলিভারি ফর্ম
                        </span>
                        <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                            অর্ডার কনফার্ম করতে নিচের ফর্মটি পূরণ করুন
                        </h2>
                        <p className="text-slate-600 text-xs sm:text-sm max-w-xl mx-auto mt-2 leading-relaxed">
                            কোনো অগ্রিম পেমেন্ট নেই! পণ্য হাতে পেয়ে ডেলিভারি ম্যানের সামনে দেখে মূল্য পরিশোধ করবেন।
                        </p>
                    </div>

                    {/* Order Box Container */}
                    <div className="bg-slate-50/80 rounded-3xl border border-slate-200/90 shadow-[0_20px_50px_rgba(0,0,0,0.06)] overflow-hidden">
                        
                        {orderSuccess ? (
                            /* ── SUCCESS STATE SCREEN ── */
                            <div className="p-8 sm:p-12 text-center bg-white space-y-6 animate-in zoom-in-95 duration-300">
                                <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                                    <Check className="w-10 h-10 stroke-[3]" />
                                </div>

                                <div>
                                    <span className="text-xs font-bold text-emerald-700 uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                                        অর্ডারটি সফল হয়েছে
                                    </span>
                                    <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
                                        অভিনন্দন! আপনার অর্ডারটি গৃহীত হয়েছে
                                    </h3>
                                    <p className="text-slate-600 text-sm mt-1 max-w-md mx-auto">
                                        অর্ডার নম্বর: <strong className="text-emerald-700 font-mono text-base">{orderSuccess.orderNumber}</strong>
                                    </p>
                                </div>

                                {/* Order Summary Card */}
                                <div className="max-w-md mx-auto bg-slate-50 rounded-2xl p-5 border border-slate-200 text-left space-y-3 text-xs sm:text-sm">
                                    <h4 className="font-extrabold text-slate-800 border-b border-slate-200 pb-2">
                                        অর্ডার বিবরণী:
                                    </h4>
                                    <div className="space-y-2">
                                        {orderSuccess.items.map((item, idx) => (
                                            <div key={idx} className="flex justify-between items-center text-slate-700">
                                                <span>{item.name} × {item.qty}</span>
                                                <span className="font-bold">{formatPrice(item.lineTotal)}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="border-t border-slate-200 pt-2 flex justify-between text-slate-600">
                                        <span>ডেলিভারি চার্জ:</span>
                                        <span className="font-bold">{formatPrice(orderSuccess.deliveryFee)}</span>
                                    </div>
                                    <div className="border-t border-slate-300 pt-2 flex justify-between font-black text-slate-900 text-sm sm:text-base">
                                        <span>সর্বমোট প্রদেয়:</span>
                                        <span className="text-emerald-700">{formatPrice(orderSuccess.grandTotal)}</span>
                                    </div>
                                    <div className="border-t border-slate-200 pt-2 text-[11px] text-slate-500 space-y-0.5">
                                        <p><strong>গ্রাহকের নাম:</strong> {orderSuccess.customer.name}</p>
                                        <p><strong>মোবাইল নম্বর:</strong> {orderSuccess.customer.phone}</p>
                                        <p><strong>ঠিকানা:</strong> {orderSuccess.customer.address}</p>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                                    <a
                                        href={getWhatsAppUrl()}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20ba59] text-white font-extrabold text-sm px-6 py-3.5 rounded-xl shadow-lg shadow-emerald-500/20 transition-all hover:scale-105 active:scale-95"
                                    >
                                        <Phone className="w-4 h-4 fill-white" />
                                        <span>হোয়াটসঅ্যাপে দ্রুত কনফার্ম করুন</span>
                                    </a>
                                    <button
                                        onClick={() => {
                                            setOrderSuccess(null);
                                            window.scrollTo({ top: 0, behavior: "smooth" });
                                        }}
                                        className="w-full sm:w-auto inline-flex items-center justify-center text-slate-700 hover:text-slate-900 font-bold text-sm px-6 py-3.5 rounded-xl border border-slate-300 hover:bg-slate-100 transition-all"
                                    >
                                        <span>আরও কেনাকাটা করুন</span>
                                    </button>
                                </div>
                            </div>
                        ) : (
                            /* ── ORDER FORM GRID ── */
                            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80">
                                
                                {/* ── Left Column: Live Cart Summary (Cols: 5) ── */}
                                <div className="lg:col-span-5 p-6 sm:p-8 bg-slate-50 flex flex-col justify-between gap-6">
                                    <div>
                                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                                            <div className="flex items-center gap-2 font-black text-slate-900 text-sm sm:text-base">
                                                <ShoppingBag className="w-4 h-4 text-emerald-600" />
                                                <span>নির্বাচিত পণ্যসমূহ ({totalItemsCount} টি)</span>
                                            </div>
                                            {selectedItems.length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={clearAllSelection}
                                                    className="text-xs text-rose-600 hover:text-rose-800 font-bold"
                                                >
                                                    ক্লিয়ার করুন
                                                </button>
                                            )}
                                        </div>

                                        {/* Error Alert */}
                                        {errors.general && (
                                            <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-bold flex items-center gap-2">
                                                <span>⚠️ {errors.general}</span>
                                            </div>
                                        )}

                                        {/* Selected Items List */}
                                        {selectedItems.length === 0 ? (
                                            <div className="py-8 text-center text-slate-500 text-xs sm:text-sm">
                                                <p className="font-bold text-slate-700">কোনো পণ্য সিলেক্ট করা হয়নি</p>
                                                <p className="text-[11px] text-slate-400 mt-1">
                                                    উপরের তালিকা থেকে আপনার পছন্দের পণ্যটি সিলেক্ট করুন।
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={selectAllProducts}
                                                    className="mt-3 text-xs font-bold text-emerald-600 underline"
                                                >
                                                    সবগুলো একসাথে যোগ করুন
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="mt-4 space-y-3 max-h-64 overflow-y-auto pr-1">
                                                {selectedItems.map((item) => (
                                                    <div 
                                                        key={item.id} 
                                                        className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-2xs"
                                                    >
                                                        <div className="relative w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden shrink-0">
                                                            {item.productImages?.[0]?.url || item.images?.[0] ? (
                                                                <Image
                                                                    src={item.productImages?.[0]?.url || item.images?.[0]}
                                                                    alt={item.name}
                                                                    fill
                                                                    className="object-contain p-1"
                                                                />
                                                            ) : (
                                                                <div className="w-full h-full flex items-center justify-center text-lg">📦</div>
                                                            )}
                                                        </div>

                                                        <div className="flex-1 min-w-0">
                                                            <h4 className="font-bold text-slate-900 text-xs truncate">
                                                                {item.name}
                                                            </h4>
                                                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                                                                <span>{formatPrice(item.effectivePrice)}</span>
                                                                <span>×</span>
                                                                <span className="font-bold text-slate-800">{item.qty} টি</span>
                                                            </div>
                                                        </div>

                                                        <div className="text-right shrink-0">
                                                            <span className="font-black text-xs text-emerald-700">
                                                                {formatPrice(item.lineTotal)}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => toggleProduct(item.id)}
                                                                className="block text-[10px] text-slate-400 hover:text-rose-600 mt-0.5 ml-auto"
                                                            >
                                                                বাদ দিন
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {/* Cost Calculations */}
                                        <div className="mt-6 pt-4 border-t border-slate-200 space-y-2 text-xs sm:text-sm">
                                            <div className="flex justify-between text-slate-600">
                                                <span>পণ্যের মোট মূল্য:</span>
                                                <span className="font-bold text-slate-800">{formatPrice(subtotal)}</span>
                                            </div>

                                            <div className="flex justify-between text-slate-600">
                                                <span>ডেলিভারি চার্জ:</span>
                                                <span className="font-bold text-slate-800">{formatPrice(deliveryFee)}</span>
                                            </div>

                                            {totalSavings > 0 && (
                                                <div className="flex justify-between text-emerald-700 bg-emerald-50/70 p-2 rounded-xl text-xs font-bold border border-emerald-100">
                                                    <span>🎉 আপনার মোট সেভিংস:</span>
                                                    <span>{formatPrice(totalSavings)}</span>
                                                </div>
                                            )}

                                            <div className="flex justify-between font-black text-slate-900 text-base sm:text-lg pt-2 border-t border-slate-200">
                                                <span>সর্বমোট প্রদেয়:</span>
                                                <span className="text-emerald-700">{formatPrice(grandTotal)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Security Guarantee Note */}
                                    <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200/70 text-xs text-emerald-950 space-y-1">
                                        <p className="font-extrabold flex items-center gap-1.5 text-emerald-800">
                                            <ShieldCheck className="w-4 h-4 text-emerald-600" />
                                            <span>১০০% নিরাপদ শপিং এর প্রতিশ্রুতি</span>
                                        </p>
                                        <p className="text-[11px] text-emerald-900/80 leading-relaxed">
                                            ডেলিভারি ম্যানের সামনে প্যাকেট চেক করে তারপর টাকা পরিশোধ করবেন। কোনো অগ্রিম টাকা দেওয়ার প্রয়োজন নেই।
                                        </p>
                                    </div>
                                </div>

                                {/* ── Right Column: Customer Details Form (Cols: 7) ── */}
                                <div className="lg:col-span-7 p-6 sm:p-8 bg-white">
                                    <form onSubmit={handleSubmit} onFocus={handleFormFocus} className="space-y-4">
                                        
                                        {/* Full Name */}
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                                আপনার সম্পূর্ণ নাম <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                placeholder="উদা: মোঃ আরিফুল ইসলাম"
                                                value={form.name}
                                                onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                                                className={`w-full px-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 ${
                                                    errors.name ? "border-rose-400 focus:ring-rose-200" : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-100"
                                                }`}
                                            />
                                            {errors.name && <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errors.name}</p>}
                                        </div>

                                        {/* Mobile Phone */}
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                                ১১ ডিজিটের মোবাইল নম্বর <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="tel"
                                                required
                                                placeholder="01XXXXXXXXX"
                                                value={form.phone}
                                                onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                                                className={`w-full px-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 ${
                                                    errors.phone ? "border-rose-400 focus:ring-rose-200" : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-100"
                                                }`}
                                            />
                                            {errors.phone && <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errors.phone}</p>}
                                        </div>

                                        {/* Delivery Area Selection */}
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                                ডেলিভারি এলাকা সিলেক্ট করুন <span className="text-rose-500">*</span>
                                            </label>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <label className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                                                    form.area === "inside" 
                                                        ? "border-emerald-600 bg-emerald-50/50" 
                                                        : "border-slate-200 hover:border-slate-300"
                                                }`}>
                                                    <input
                                                        type="radio"
                                                        name="area"
                                                        value="inside"
                                                        checked={form.area === "inside"}
                                                        onChange={() => setForm(prev => ({ ...prev, area: "inside" }))}
                                                        className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                                                    />
                                                    <div>
                                                        <span className="block font-bold text-xs text-slate-900">ঢাকা সিটির ভেতরে</span>
                                                        <span className="text-[11px] text-slate-500">ডেলিভারি চার্জ: ৳{insideFee}</span>
                                                    </div>
                                                </label>

                                                <label className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                                                    form.area === "outside" 
                                                        ? "border-emerald-600 bg-emerald-50/50" 
                                                        : "border-slate-200 hover:border-slate-300"
                                                }`}>
                                                    <input
                                                        type="radio"
                                                        name="area"
                                                        value="outside"
                                                        checked={form.area === "outside"}
                                                        onChange={() => setForm(prev => ({ ...prev, area: "outside" }))}
                                                        className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                                                    />
                                                    <div>
                                                        <span className="block font-bold text-xs text-slate-900">ঢাকা সিটির বাইরে</span>
                                                        <span className="text-[11px] text-slate-500">ডেলিভারি চার্জ: ৳{outsideFee}</span>
                                                    </div>
                                                </label>
                                            </div>
                                        </div>

                                        {/* Full Address */}
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                                আপনার সম্পূর্ণ ডেলিভারি ঠিকানা <span className="text-rose-500">*</span>
                                            </label>
                                            <textarea
                                                required
                                                rows={2}
                                                placeholder="জেলা, থানা, এলাকা, রোড নম্বর, বাসা বা ফ্ল্যাট নম্বর লিখুন..."
                                                value={form.address}
                                                onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                                                className={`w-full px-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 resize-none ${
                                                    errors.address ? "border-rose-400 focus:ring-rose-200" : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-100"
                                                }`}
                                            />
                                            {errors.address && <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errors.address}</p>}
                                        </div>

                                        {/* Optional Note */}
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                                স্পেশাল নোট (ঐচ্ছিক)
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="কোনো বিশেষ নির্দেশনা থাকলে লিখুন..."
                                                value={form.note}
                                                onChange={(e) => setForm(prev => ({ ...prev, note: e.target.value }))}
                                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                                            />
                                        </div>

                                        {/* Payment Method Badge */}
                                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                                            <span className="font-bold text-slate-700 flex items-center gap-1.5">
                                                <Banknote className="w-4 h-4 text-emerald-600" />
                                                পেমেন্ট মেথড:
                                            </span>
                                            <span className="font-extrabold text-emerald-700 bg-emerald-100/60 px-2.5 py-1 rounded-md">
                                                ক্যাশ অন ডেলিভারি (COD)
                                            </span>
                                        </div>

                                        {/* Submit Button */}
                                        <button
                                            type="submit"
                                            disabled={isSubmitting || selectedItems.length === 0}
                                            className={`w-full py-4 px-6 rounded-2xl font-black text-base text-white flex items-center justify-center gap-2.5 shadow-xl transition-all ${
                                                isSubmitting || selectedItems.length === 0
                                                    ? "bg-slate-400 cursor-not-allowed"
                                                    : "bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-700 hover:to-teal-700 shadow-emerald-600/30 active:scale-[0.98]"
                                            }`}
                                        >
                                            {isSubmitting ? (
                                                <>
                                                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                    <span>অর্ডার প্রসেস হচ্ছে...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <ShoppingBag className="w-5 h-5" />
                                                    <span>
                                                        {selectedItems.length === 0 
                                                            ? "প্রোডাক্ট সিলেক্ট করুন" 
                                                            : `অর্ডার নিশ্চিত করুন — ${formatPrice(grandTotal)}`}
                                                    </span>
                                                </>
                                            )}
                                        </button>

                                        <p className="text-[11px] text-center text-slate-500">
                                            🔒 আপনার তথ্য সম্পূর্ণ সুরক্ষিত। অর্ডার সাবমিট করলে আমাদের প্রতিনিধি কল করে নিশ্চিত করবে।
                                        </p>

                                    </form>
                                </div>

                            </div>
                        )}

                    </div>

                </div>
            </section>

            {/* ══ 6. FREQUENTLY ASKED QUESTIONS (FAQ) ══ */}
            <section className="py-12 sm:py-16 bg-[#fafbfc] border-t border-slate-100">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    
                    <div className="text-center mb-10">
                        <span className="inline-block text-xs font-black tracking-widest uppercase bg-slate-200 text-slate-700 rounded-full px-4 py-1.5 mb-2">
                            সাধারণ প্রশ্নোত্তর
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                            সচরাচর জিজ্ঞাসিত প্রশ্নসমূহ
                        </h2>
                    </div>

                    <div className="space-y-3.5">
                        {[
                            {
                                q: "প্রোডাক্টগুলো কি ১০০% আসল (Original)?",
                                a: "জি হ্যাঁ! Pashora Shop শুধুমাত্র ১০০% টেস্টেড ও জেনুইন কোয়ালিটির আসল পণ্য সরবরাহ করে। কোনো নকল বা নিম্নমানের প্রোডাক্ট আমরা বিক্রি করি না।"
                            },
                            {
                                q: "আমি কি একাধিক পণ্য একসাথে সিলেক্ট করে একটি অর্ডারে নিতে পারব?",
                                a: "অবশ্যই! আমাদের এই ল্যান্ডিং পেজে আপনি আপনার ইচ্ছেমতো ১টি, ২টি বা সবকটি পণ্য একসাথে সিলেক্ট করতে পারবেন এবং ডেলিভারি চার্জ মাত্র একবারই যুক্ত হবে।"
                            },
                            {
                                q: "ডেলিভারির সময় কি প্যাকেট চেক করে টাকা দেওয়া যাবে?",
                                a: "হ্যাঁ! আমাদের সারা বাংলাদেশে ক্যাশ অন ডেলিভারি সুবিধা রয়েছে। ডেলিভারি ম্যানের সামনে পণ্য দেখে চেক করে মূল্য পরিশোধ করতে পারবেন।"
                            },
                            {
                                q: "কতদিনের মধ্যে ডেলিভারি পাবো?",
                                a: "ঢাকা সিটির ভেতরে ১-২ দিনের মধ্যে এবং ঢাকা সিটির বাইরে ২-৪ দিনের মধ্যে দ্রুততম সময়ে কুরিয়ারের মাধ্যমে আপনার ঠিকানায় পণ্য পৌঁছে দেওয়া হয়।"
                            },
                            {
                                q: "পণ্যে কোনো সমস্যা থাকলে কী করবো?",
                                a: "কোনো সমস্যাযুক্ত পণ্য পেলে আমরা তা ফিক্স (সার্ভিসিং) করে দিই বা প্রয়োজনীয় ওয়ারেন্টি সুবিধা প্রদান করি। তবে লক্ষ্য রাখবেন, এটি শুধুমাত্র যেসকল প্রোডাক্টে ওয়ারেন্টি প্রযোজ্য সেগুলোর ক্ষেত্রে কার্যকর। কোনো সমস্যা হলে সাথে সাথে আমাদের কাস্টমার কেয়ারে জানালে দ্রুত সমাধান পাবেন।"
                            }
                        ].map((faq, idx) => (
                            <details
                                key={idx}
                                className="group bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 transition-all open:shadow-sm"
                            >
                                <summary className="flex items-center justify-between font-bold text-slate-900 text-sm sm:text-base cursor-pointer list-none">
                                    <span className="flex items-center gap-2">
                                        <HelpCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                                        {faq.q}
                                    </span>
                                    <ChevronDown className="w-4 h-4 text-slate-400 group-open:rotate-180 transition-transform shrink-0 ml-2" />
                                </summary>
                                <p className="text-slate-600 text-xs sm:text-sm mt-3 pt-3 border-t border-slate-100 leading-relaxed pl-6">
                                    {faq.a}
                                </p>
                            </details>
                        ))}
                    </div>

                </div>
            </section>

            {/* ══ 7. FOOTER ══ */}
            <footer className="bg-slate-900 text-slate-400 py-10 px-4 sm:px-6 lg:px-8 border-t border-slate-800 text-center text-xs">
                <div className="max-w-4xl mx-auto space-y-4">
                    <div className="flex items-center justify-center gap-2 text-white font-extrabold text-base">
                        <Image src="/logo.png" alt={siteName} width={28} height={28} className="rounded-lg" />
                        <span>{siteName || "Pashora Shop"}</span>
                    </div>
                    <p className="text-slate-400 max-w-md mx-auto text-[11px] leading-relaxed">
                        বাংলাদেশের বিশ্বস্ত গ্যাজেট ও লাইফস্টাইল ই-কমার্স শপ। মানসম্মত পণ্য ও সর্বোচ্চ গ্রাহক সন্তুষ্টিই আমাদের মূল লক্ষ্য।
                    </p>
                    <div className="pt-4 border-t border-slate-800 text-slate-500 text-[10px]">
                        © {new Date().getFullYear()} {siteName}. All Rights Reserved.
                    </div>
                </div>
            </footer>

            {/* ══ 8. STICKY MOBILE BOTTOM BAR ══ */}
            <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 p-3 sm:hidden shadow-[0_-5px_20px_rgba(0,0,0,0.08)]">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col">
                        <span className="text-[10px] text-slate-500 font-semibold">
                            {totalItemsCount > 0 ? `${totalItemsCount} টি পণ্য নির্বাচিত` : "কোনো পণ্য নেই"}
                        </span>
                        <span className="text-base font-black text-emerald-700">
                            {formatPrice(grandTotal)}
                        </span>
                    </div>
                    <button
                        onClick={scrollToOrderForm}
                        className="flex-1 max-w-[200px] py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md shadow-emerald-600/30 flex items-center justify-center gap-1.5 active:scale-95"
                    >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>অর্ডার সম্পন্ন করুন</span>
                    </button>
                </div>
            </div>

        </div>
    );
}

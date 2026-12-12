"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { formatCurrency } from "@/lib/utils/format";
import { Loader2, Lock, MapPin, Truck, Coins, CreditCard } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const BANGLADESH_DISTRICTS = [
    "Bagerhat", "Bandarban", "Barguna", "Barisal", "Bhola", "Bogra", "Brahmanbaria", "Chandpur", "Chittagong", "Chuadanga", "Comilla", "Cox's Bazar", "Dhaka", "Dinajpur", "Faridpur", "Feni", "Gaibandha", "Gazipur", "Gopalganj", "Habiganj", "Jamalpur", "Jessore", "Jhalokati", "Jhenaidah", "Joypurhat", "Khagrachhari", "Khulna", "Kishoreganj", "Kurigram", "Kushtia", "Lakshmipur", "Lalmonirhat", "Madaripur", "Magura", "Manikganj", "Meherpur", "Maulvibazar", "Munshiganj", "Mymensingh", "Naogaon", "Narail", "Narayanganj", "Narsingdi", "Natore", "Nawabganj", "Netrokona", "Nilphamari", "Noakhali", "Pabna", "Panchagarh", "Patuakhali", "Pirojpur", "Rajbari", "Rajshahi", "Rangamati", "Rangpur", "Satkhira", "Shariatpur", "Sherpur", "Sirajganj", "Sunamganj", "Sylhet", "Tangail", "Thakurgaon"
];

export default function ExpressCheckout({ params }) {
    const { productId } = params;
    const router = useRouter();

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [settings, setSettings] = useState({
        shipping_fee_inside: "70",
        shipping_fee_outside: "130"
    });

    const [selections, setSelections] = useState({});

    const getOptionsMap = (product) => {
        const optionsMap = {};
        if (product && product.variants && product.variants.length > 0) {
            product.variants.forEach(v => {
                if (v.size) {
                    if (!optionsMap["Size"]) optionsMap["Size"] = new Set();
                    optionsMap["Size"].add(v.size);
                }
                if (v.color) {
                    if (!optionsMap["Color"]) optionsMap["Color"] = new Set();
                    optionsMap["Color"].add(v.color);
                }
            });
        }
        return optionsMap;
    };

    const optionsMap = getOptionsMap(product);
    const optionKeys = Object.keys(optionsMap);

    const getSelectedVariant = () => {
        if (!product || !product.variants || product.variants.length === 0) return null;
        return product.variants.find(v => {
            if (optionsMap["Size"] && v.size !== selections["Size"]) return false;
            if (optionsMap["Color"] && v.color !== selections["Color"]) return false;
            return true;
        });
    };

    const selectedVariant = getSelectedVariant();

    // Checkout Form State
    const [form, setForm] = useState({
        name: "",
        phone: "",
        address: "",
        city: "",
        shippingArea: "inside", // 'inside' or 'outside'
        paymentMethod: "COD"   // 'COD' or 'ONLINE'
    });

    useEffect(() => {
        // Fetch product details and site settings in parallel
        async function loadData() {
            try {
                const [productRes, settingsRes] = await Promise.all([
                    fetch(`/api/products/${productId}`),
                    fetch("/api/settings")
                ]);

                if (productRes.ok) {
                    const productData = await productRes.json();
                    setProduct(productData);

                    // Track InitiateCheckout for FB & TikTok
                    const priceVal = Number(productData.salePrice || productData.price || 0);
                    import("@/lib/fpixel").then(fb => {
                        fb.event("InitiateCheckout", {
                            content_name: productData.name,
                            content_ids: [productData.id],
                            content_type: "product",
                            value: priceVal,
                            currency: "BDT"
                        });
                    }).catch(() => {});
                    import("@/lib/ttpixel").then(tt => {
                        tt.event("InitiateCheckout", {
                            contents: [{
                                content_id: productData.id,
                                content_type: "product",
                                content_name: productData.name,
                                quantity: 1,
                                price: priceVal
                            }],
                            value: priceVal,
                            currency: "BDT"
                        });
                    }).catch(() => {});
                }

                if (settingsRes.ok) {
                    const settingsData = await settingsRes.json();
                    setSettings(settingsData);
                }
            } catch (e) {
                console.error("Failed to load express checkout data:", e);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [productId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;

        let cleanPhone = (form.phone || "").replace(/\D/g, "");
        if (cleanPhone.startsWith("880") && cleanPhone.length >= 13) cleanPhone = "0" + cleanPhone.slice(3);
        else if (cleanPhone.startsWith("88") && cleanPhone.length >= 12) cleanPhone = "0" + cleanPhone.slice(2);
        else if (cleanPhone.length === 10 && cleanPhone.startsWith("1")) cleanPhone = "0" + cleanPhone;

        if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
            toast.error("অনুগ্রহ করে সঠিক ১১-সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।");
            return;
        }

        setSubmitting(true);

        if (optionKeys.length > 0) {
            const missing = optionKeys.filter(key => !selections[key]);
            if (missing.length > 0) {
                toast.error(`দয়া করে ${missing.join(", ")} সিলেক্ট করুন`);
                setSubmitting(false);
                return;
            }
        }

        const basePrice = product.salePrice && product.salePrice < product.price ? product.salePrice : product.price;
        const hasVariantPrices = selectedVariant && (selectedVariant.price !== null && selectedVariant.price !== undefined || selectedVariant.salePrice !== null && selectedVariant.salePrice !== undefined);
        const finalPrice = hasVariantPrices
            ? (selectedVariant.salePrice !== null && selectedVariant.salePrice !== undefined && selectedVariant.salePrice !== "" ? Number(selectedVariant.salePrice) : Number(selectedVariant.price))
            : basePrice + (selectedVariant ? (selectedVariant.priceAdjustment || 0) : 0);
        const shippingCost = form.shippingArea === "inside"
            ? (Number(settings.shipping_fee_inside) || 70)
            : (Number(settings.shipping_fee_outside) || 130);

        // Split name into firstName and lastName as required by /api/checkout
        const nameParts = form.name.trim().split(" ");
        const firstName = nameParts[0] || "Customer";
        const lastName = nameParts.slice(1).join(" ") || " ";

        try {
            // Create Order payload compliant with /api/checkout schema
            const orderData = {
                items: [{
                    product: {
                        id: product.id,
                        name: product.name,
                        price: product.price,
                        salePrice: product.salePrice
                    },
                    variant: selectedVariant ? {
                        id: selectedVariant.id,
                        size: selectedVariant.size,
                        color: selectedVariant.color,
                        priceAdjustment: selectedVariant.priceAdjustment,
                        price: selectedVariant.price,
                        salePrice: selectedVariant.salePrice,
                        stock: selectedVariant.stock
                    } : null,
                    quantity: 1,
                    price: finalPrice
                }],
                customer: {
                    firstName,
                    lastName,
                    phone: cleanPhone,
                    address: form.address,
                    city: form.city || (form.shippingArea === "inside" ? "Dhaka" : "Outside Dhaka"),
                    shippingArea: form.shippingArea,
                    paymentMethod: form.paymentMethod
                },
                shippingCost,
                couponCode: null,
                affiliateCode: null
            };

            const res = await fetch('/api/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderData)
            });

            if (res.ok) {
                const data = await res.json();
                
                // If the payment method was ONLINE, redirect to UddoktaPay
                if (data.paymentUrl) {
                    window.location.href = data.paymentUrl;
                } else {
                    router.push(`/order-success/${data.orderId}`);
                }
            } else {
                const errData = await res.json();
                toast.error(errData.error || "অর্ডার প্লেস করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
            }
        } catch (error) {
            console.error(error);
            toast.error("একটি সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-gray-400 w-8 h-8" /></div>;
    if (!product) return <div className="p-8 text-center text-red-500">Product not found</div>;

    const basePrice = product.salePrice && product.salePrice < product.price ? product.salePrice : product.price;
    const hasVariantPrices = selectedVariant && (selectedVariant.price !== null && selectedVariant.price !== undefined || selectedVariant.salePrice !== null && selectedVariant.salePrice !== undefined);
    const finalPrice = hasVariantPrices
        ? (selectedVariant.salePrice !== null && selectedVariant.salePrice !== undefined && selectedVariant.salePrice !== "" ? Number(selectedVariant.salePrice) : Number(selectedVariant.price))
        : basePrice + (selectedVariant ? (selectedVariant.priceAdjustment || 0) : 0);
    const shippingCost = form.shippingArea === "inside"
        ? (Number(settings.shipping_fee_inside) || 70)
        : (Number(settings.shipping_fee_outside) || 130);
    const orderTotal = finalPrice + shippingCost;

    return (
        <div className="min-h-screen bg-gray-50 py-12 font-sans">
            <div className="container mx-auto px-4 max-w-3xl">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-black text-gray-900">Express Checkout</h1>
                    <p className="text-gray-500 mt-1">Complete your purchase in seconds</p>
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                    {/* Order Summary */}
                    <div className="bg-white p-6 rounded-2xl border shadow-sm h-fit space-y-4">
                        <h2 className="font-bold text-lg text-gray-900 border-b pb-2">Order Summary</h2>
                        <div className="flex gap-4 pb-4 border-b">
                            <div className="relative w-20 h-20 bg-gray-100 rounded-xl overflow-hidden border">
                                {(product.images?.[0] || product.productImages?.[0]?.url) ? (
                                    <Image src={product.images?.[0] || product.productImages[0].url} alt={product.name} fill className="object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-gray-300">📦</div>
                                )}
                            </div>
                            <div className="flex-1 space-y-1">
                                <h3 className="font-bold text-sm text-gray-900 line-clamp-2 leading-snug">{product.name}</h3>
                                <p className="text-gray-500 text-xs font-semibold">Qty: 1</p>
                                <p className="font-black text-red-600 text-sm">{formatCurrency(finalPrice)}</p>
                            </div>
                        </div>
                        
                        <div className="space-y-2 text-sm border-b pb-4">
                            <div className="flex justify-between text-gray-600">
                                <span>Subtotal</span>
                                <span className="font-semibold">{formatCurrency(finalPrice)}</span>
                            </div>
                            <div className="flex justify-between text-gray-600">
                                <span>Delivery Fee</span>
                                <span className="font-semibold">{formatCurrency(shippingCost)}</span>
                            </div>
                        </div>

                        <div className="flex justify-between font-black text-lg pt-2 text-gray-900">
                            <span>Total</span>
                            <span className="text-red-600">{formatCurrency(orderTotal)}</span>
                        </div>
                    </div>

                    {/* Form */}
                    <div className="bg-white p-6 rounded-2xl border shadow-sm">
                        <h2 className="font-bold text-lg text-gray-900 border-b pb-2 mb-4">Shipping Details</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {optionKeys.length > 0 && (
                                <div className="space-y-3 pb-4 border-b">
                                    <h3 className="font-bold text-sm text-gray-800">সাইজ সিলেক্ট করুন (Select Size)</h3>
                                    {optionKeys.map(key => (
                                        <div key={key} className="space-y-2">
                                            <div className="flex justify-between items-center text-xs font-semibold text-gray-600">
                                                <span>{key === "Size" ? "সাইজ" : key === "Color" ? "কালার" : key}</span>
                                                <span className="text-black font-bold">{selections[key]}</span>
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {Array.from(optionsMap[key]).map(val => (
                                                    <button
                                                        key={val}
                                                        type="button"
                                                        onClick={() => setSelections(prev => ({ ...prev, [key]: val }))}
                                                        className={`px-4 py-2.5 text-xs font-bold rounded-lg border-2 transition-all ${
                                                            selections[key] === val
                                                                ? "border-black bg-black text-white shadow-md"
                                                                : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 text-gray-700"
                                                        }`}
                                                    >
                                                        {val}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                            <div>
                                <label className="block text-sm font-semibold mb-1 text-gray-700">Full Name</label>
                                <input
                                    required
                                    type="text"
                                    placeholder="আপনার নাম লিখুন"
                                    className="w-full p-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black/5 text-sm"
                                    value={form.name}
                                    onChange={e => setForm({ ...form, name: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold mb-1 text-gray-700">Phone Number</label>
                                <input
                                    required
                                    type="tel"
                                    placeholder="১১ ডিজিটের মোবাইল নম্বর"
                                    className="w-full p-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black/5 text-sm"
                                    value={form.phone}
                                    onChange={e => setForm({ ...form, phone: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold mb-2 text-gray-800">
                                    ডেলিভারি এলাকা (DELIVERY AREA)
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    {/* Inside Dhaka Card */}
                                    <button
                                        type="button"
                                        onClick={() => setForm({ ...form, shippingArea: "inside", city: "Dhaka" })}
                                        className={`relative flex items-center justify-between p-3.5 border-2 rounded-xl transition-all duration-200 text-left select-none outline-none ${
                                            form.shippingArea === "inside"
                                                ? "border-emerald-600 bg-emerald-50/20 text-emerald-950 shadow-sm"
                                                : "border-gray-200 bg-white hover:border-gray-300 text-gray-700"
                                        }`}
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${form.shippingArea === "inside" ? "bg-emerald-500/10 text-emerald-600" : "bg-gray-100 text-gray-500"}`}>
                                                <MapPin className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-xs">Inside Dhaka</p>
                                            </div>
                                        </div>
                                        <span className={`font-bold text-xs ${form.shippingArea === "inside" ? "text-emerald-600" : "text-gray-700"}`}>
                                            ৳{Number(settings.shipping_fee_inside) || 70}
                                        </span>
                                    </button>

                                    {/* Outside Dhaka Card */}
                                    <button
                                        type="button"
                                        onClick={() => setForm({ ...form, shippingArea: "outside", city: form.city === "Dhaka" ? "" : form.city })}
                                        className={`relative flex items-center justify-between p-3.5 border-2 rounded-xl transition-all duration-200 text-left select-none outline-none ${
                                            form.shippingArea === "outside"
                                                ? "border-emerald-600 bg-emerald-50/20 text-emerald-950 shadow-sm"
                                                : "border-gray-200 bg-white hover:border-gray-300 text-gray-700"
                                        }`}
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${form.shippingArea === "outside" ? "bg-emerald-500/10 text-emerald-600" : "bg-gray-100 text-gray-500"}`}>
                                                <Truck className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-xs">Outside Dhaka</p>
                                            </div>
                                        </div>
                                        <span className={`font-bold text-xs ${form.shippingArea === "outside" ? "text-emerald-600" : "text-gray-700"}`}>
                                            ৳{Number(settings.shipping_fee_outside) || 130}
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {form.shippingArea === "outside" && (
                                <div className="transition-all duration-200">
                                    <label className="block text-sm font-semibold mb-1 text-gray-700">City / District</label>
                                    <select
                                        required
                                        className="w-full p-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black/5 text-sm bg-white cursor-pointer"
                                        value={form.city}
                                        onChange={e => setForm({ ...form, city: e.target.value })}
                                    >
                                        <option value="" disabled>Select District</option>
                                        {BANGLADESH_DISTRICTS.filter(d => d !== "Dhaka").map((district) => (
                                            <option key={district} value={district}>{district}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-semibold mb-1 text-gray-700">Full Address</label>
                                <textarea
                                    required
                                    placeholder="আপনার বিস্তারিত ঠিকানা লিখুন"
                                    className="w-full p-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black/5 text-sm"
                                    rows="2"
                                    value={form.address}
                                    onChange={e => setForm({ ...form, address: e.target.value })}
                                />
                            </div>

                            <div className="pt-4 border-t">
                                <label className="block text-sm font-bold mb-2 text-gray-800">Payment Method</label>
                                <div className="grid grid-cols-1 gap-2.5">
                                    {/* Cash on Delivery */}
                                    <label
                                        className={`relative flex items-center gap-3 p-3.5 border-2 rounded-xl cursor-pointer transition-all duration-200 select-none ${
                                            form.paymentMethod === 'COD'
                                                ? "border-black bg-black text-white shadow-md scale-[1.01]"
                                                : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 text-gray-700"
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="paymentMethod"
                                            value="COD"
                                            checked={form.paymentMethod === 'COD'}
                                            onChange={() => setForm({ ...form, paymentMethod: 'COD' })}
                                            className="sr-only"
                                        />
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${form.paymentMethod === 'COD' ? "bg-white/20" : "bg-gray-100"}`}>
                                            <Coins className={`w-5 h-5 ${form.paymentMethod === 'COD' ? "text-white" : "text-gray-600"}`} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-bold leading-tight">Cash on Delivery</p>
                                            <p className={`text-xs mt-0.5 ${form.paymentMethod === 'COD' ? "text-gray-300" : "text-gray-500"}`}>হাতে পেয়ে টাকা পরিশোধ (৳১০০% নিরাপদ)</p>
                                        </div>
                                        {form.paymentMethod === 'COD' && (
                                            <div className="absolute top-3 right-3 w-4 h-4 bg-white rounded-full flex items-center justify-center shadow-sm">
                                                <div className="w-2 h-2 bg-black rounded-full" />
                                            </div>
                                        )}
                                    </label>

                                    {/* Online Payment */}
                                    <label
                                        className={`relative flex items-center gap-3 p-3.5 border-2 rounded-xl cursor-pointer transition-all duration-200 select-none ${
                                            form.paymentMethod === 'ONLINE'
                                                ? "border-black bg-black text-white shadow-md scale-[1.01]"
                                                : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 text-gray-700"
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="paymentMethod"
                                            value="ONLINE"
                                            checked={form.paymentMethod === 'ONLINE'}
                                            onChange={() => setForm({ ...form, paymentMethod: 'ONLINE' })}
                                            className="sr-only"
                                        />
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${form.paymentMethod === 'ONLINE' ? "bg-white/20" : "bg-gray-100"}`}>
                                            <CreditCard className={`w-5 h-5 ${form.paymentMethod === 'ONLINE' ? "text-white" : "text-gray-600"}`} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-bold leading-tight">Online Payment</p>
                                            <p className={`text-xs mt-0.5 ${form.paymentMethod === 'ONLINE' ? "text-gray-300" : "text-gray-500"}`}>bKash, Nagad, Rocket, Cards (মার্কেট সেরা ডিসকাউন্ট)</p>
                                        </div>
                                        {form.paymentMethod === 'ONLINE' && (
                                            <div className="absolute top-3 right-3 w-4 h-4 bg-white rounded-full flex items-center justify-center shadow-sm">
                                                <div className="w-2 h-2 bg-black rounded-full" />
                                            </div>
                                        )}
                                    </label>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full bg-black text-white h-12 rounded-xl font-black text-lg mt-6 hover:bg-black/90 transition-all flex items-center justify-center gap-2 shadow-lg"
                            >
                                {submitting ? <Loader2 className="animate-spin" /> : <Lock className="w-4 h-4" />}
                                Place Order — {formatCurrency(orderTotal)}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}

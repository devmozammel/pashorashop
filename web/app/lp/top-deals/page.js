import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/siteUrl";
import MultiProductLandingClient from "./MultiProductLandingClient";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
    const siteUrl = getSiteUrl();
    const title = "সেরা ৫টি ট্রেন্ডিং গ্যাজেট মেগা অফার | Pashora Shop";
    const description = "ফোল্ডেবল কেটলি, টু-ইন-ওয়ান ইয়ারবাডস, ৩০০ ঘণ্টা নেকব্যান্ড, সানফোর্ড লাইট ও B72-B ইয়ারবাডস — আপনার পছন্দের পণ্য সিলেক্ট করে সরাসরি ক্যাশ অন ডেলিভারিতে অর্ডার করুন!";

    return {
        title,
        description,
        alternates: { canonical: `${siteUrl}/lp/top-deals` },
        openGraph: {
            title,
            description,
            url: `${siteUrl}/lp/top-deals`,
            siteName: "Pashora Shop",
            images: [
                {
                    url: "https://res.cloudinary.com/fyxpjjdd/image/upload/v1793729600/pashora-shop/jv5qolvnmcl3v9yeirbv.jpg",
                    width: 800,
                    height: 800,
                    alt: "Pashora Shop Top 5 Gadgets"
                }
            ],
            locale: "bn_BD",
            type: "website"
        }
    };
}

export default async function TopDealsLandingPage() {
    const slugs = [
        "foldable-electric-travel-kettle-portable-water-heater",
        "2in1-premium-earbuds",
        "300-hour-unigar-ar-classic-necband",
        "sunford-light",
        "b72-b-true-wireless-bluetooth-earbuds"
    ];

    let products = [];
    try {
        const found = await prisma.product.findMany({
            where: { slug: { in: slugs } },
            include: {
                productImages: { orderBy: { sortOrder: "asc" } },
                variants: true
            }
        });

        // Maintain specific order matching slugs array
        products = slugs.map((slug) => found.find((p) => p.slug === slug)).filter(Boolean);
    } catch (err) {
        console.error("[TopDeals LP] Product fetch error:", err);
    }

    // Site settings
    let siteName = "Pashora Shop";
    let waNumber = "8801620778044";
    let settings = {
        shipping_fee_inside: "70",
        shipping_fee_outside: "130"
    };

    try {
        const settingsList = await prisma.siteSetting.findMany({
            where: { isPublic: true }
        });
        const mapped = settingsList.reduce((acc, item) => {
            acc[item.key] = item.value;
            return acc;
        }, {});

        if (mapped.store_name) siteName = mapped.store_name;
        if (mapped.whatsapp) {
            let c = mapped.whatsapp.replace(/\D/g, "");
            if (c.startsWith("0")) c = "88" + c;
            if (!c.startsWith("88")) c = "88" + c;
            waNumber = c;
        }
        if (mapped.shipping_fee_inside) settings.shipping_fee_inside = mapped.shipping_fee_inside;
        if (mapped.shipping_fee_outside) settings.shipping_fee_outside = mapped.shipping_fee_outside;
    } catch (err) {
        console.error("[TopDeals LP] Settings fetch error:", err);
    }

    const siteUrl = getSiteUrl();

    // Structured Schema
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": "সেরা ৫টি গ্যাজেট মেগা অফার কালেকশন",
        "description": "Pashora Shop সেরা ৫টি ট্রেন্ডিং গ্যাজেট স্পেশাল ডিল",
        "itemListElement": products.map((p, idx) => ({
            "@type": "ListItem",
            "position": idx + 1,
            "item": {
                "@type": "Product",
                "name": p.name,
                "url": `${siteUrl}/product/${p.slug}`,
                "image": p.productImages?.[0]?.url || p.images?.[0] || `${siteUrl}/logo.png`,
                "offers": {
                    "@type": "Offer",
                    "priceCurrency": "BDT",
                    "price": p.salePrice || p.discountPrice || p.price,
                    "availability": "https://schema.org/InStock"
                }
            }
        }))
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <MultiProductLandingClient
                products={products}
                settings={settings}
                siteName={siteName}
                waNumber={waNumber}
            />
        </>
    );
}

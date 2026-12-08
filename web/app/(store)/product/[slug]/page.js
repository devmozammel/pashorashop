
import { prisma } from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";
import { notFound } from "next/navigation";
import ProductView from "@/components/product/ProductView";
import RelatedProducts from "@/components/product/RelatedProducts";
import ProductReviews from "@/components/product/ProductReviews";
import Link from "next/link";
import { getProductDisplayImages } from "@/lib/productImages";
import { getSiteUrl } from "@/lib/siteUrl";

export const revalidate = 60; // Cache product page on Edge CDN for 60 seconds

function stripHtml(html) {
    if (!html) return "";
    return String(html)
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/\s+/g, " ")
        .trim();
}

// 1. Dynamic Metadata for SEO
export async function generateMetadata(props) {
    const params = await props.params;
    const { slug } = params;

    const product = await prisma.product.findFirst({
        where: {
            OR: [{ slug }, { id: slug }]
        },
        select: {
            name: true,
            shortDesc: true,
            description: true,
            price: true,
            salePrice: true,
            discountPrice: true,
            metaTitle: true,
            metaDescription: true,
            metaKeywords: true,
            images: true,
            productImages: {
                orderBy: { sortOrder: 'asc' },
                take: 4
            }
        }
    });

    if (!product) return {};

    const effectivePrice = product.salePrice || product.discountPrice || product.price || 0;
    const title = product.metaTitle || `${product.name} | Pashora Shop`;
    const cleanTextDesc = stripHtml(product.shortDesc || product.description);
    const description = product.metaDescription || (cleanTextDesc ? cleanTextDesc.slice(0, 160) : `Buy ${product.name} at Pashora Shop`);
    const imagesList = product.productImages?.length > 0 
        ? product.productImages.map(img => img.url) 
        : (typeof product.images === 'string' ? JSON.parse(product.images) : product.images) || ["/logo.png"];
    const firstImage = imagesList[0] || "/logo.png";
    const cleanImageUrl = firstImage.includes("res.cloudinary.com") ? firstImage.replace(/\.webp($|\?)/i, '.jpg$1') : firstImage;
    const keywords = product.metaKeywords || "";
    const siteUrl = getSiteUrl();

    return {
        title: title,
        description: description,
        keywords: keywords,
        alternates: {
            canonical: `${siteUrl}/product/${slug}`,
        },
        openGraph: {
            title: title,
            description: description,
            url: `${siteUrl}/product/${slug}`,
            images: imagesList.slice(0, 4).map(u => ({
                url: u.includes("res.cloudinary.com") ? u.replace(/\.webp($|\?)/i, '.jpg$1') : u,
                width: 1200,
                height: 630,
                alt: product.name
            })),
            type: "website",
            siteName: "Pashora Shop",
            locale: "bn_BD",
        },
        other: {
            "product:price:amount": String(effectivePrice),
            "product:price:currency": "BDT",
            "product:availability": "in stock",
            "product:condition": "new",
            "product:brand": "Pashora Shop"
        },
        twitter: {
            card: "summary_large_image",
            title: title,
            description: description,
            images: [cleanImageUrl],
        }
    };
}

export default async function ProductPage(props) {
    const params = await props.params;

    if (!params || !params.slug) {
        notFound();
    }

    const { slug } = params;

    const productRaw = await prisma.product.findFirst({
        where: {
            OR: [{ slug }, { id: slug }]
        },
        include: {
            category: true,
            subcategoryGroup: true,
            subcategoryItem: true,
            variants: {
                include: { images: true }
            },
            productImages: {
                orderBy: { sortOrder: 'asc' }
            },
            reviews: {
                where: { isApproved: true },
                orderBy: { createdAt: 'desc' },
                take: 5,
                include: { user: { select: { name: true } } }
            }
        }
    });

    if (!productRaw || (productRaw.isActive === false)) {
        notFound();
    }

    // Calculate Aggregate Rating
    const totalReviews = await prisma.review.count({ where: { productId: productRaw.id, isApproved: true } });
    const avgRatingRaw = await prisma.review.aggregate({
        where: { productId: productRaw.id, isApproved: true },
        _avg: { rating: true }
    });
    const avgRating = avgRatingRaw._avg.rating || 5;

    // Filter variants safely in JS (handling case where isActive might be missing or false)
    if (productRaw.variants) {
        productRaw.variants = productRaw.variants.filter(v => v.isActive !== false);
    }

    // Check for Active Flash Sale Pricing
    const now = new Date();
    const activeFlashSaleItem = await prisma.flashSaleItem.findFirst({
        where: {
            productId: productRaw.id,
            isActive: true,
            flashSale: {
                isActive: true,
                startsAt: { lte: now },
                endsAt: { gte: now }
            }
        }
    });

    if (activeFlashSaleItem) {
        productRaw.salePrice = activeFlashSaleItem.salePrice;
        productRaw.discountPrice = activeFlashSaleItem.salePrice; // For frontend display
    }

    // Serialize to be safe for any client components inside
    const product = serializePrisma(productRaw);

    // Prepare images using shared helper (filters empty/null URLs, fallback to legacy JSON)
    product.displayImages = getProductDisplayImages(product);

    const siteUrl = getSiteUrl();

    // JSON-LD Structured Data for Google
    const cleanSchemaDesc = stripHtml(product.metaDescription || product.shortDesc || product.description);
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": product.name,
        "image": product.displayImages,
        "description": cleanSchemaDesc ? cleanSchemaDesc.slice(0, 300) : product.name,
        "sku": product.sku || product.id,
        "brand": {
            "@type": "Brand",
            "name": "Pashora Shop"
        },
        "aggregateRating": totalReviews > 0 ? {
            "@type": "AggregateRating",
            "ratingValue": avgRating,
            "reviewCount": totalReviews
        } : undefined,
        "review": product.reviews?.map(r => ({
            "@type": "Review",
            "author": { "@type": "Person", "name": r.user?.name || "Customer" },
            "reviewRating": { "@type": "Rating", "ratingValue": r.rating },
            "reviewBody": r.comment
        })),
        "offers": {
            "@type": "Offer",
            "url": `${siteUrl}/product/${product.slug}`,
            "priceCurrency": "BDT",
            "price": product.salePrice || product.price,
            "priceValidUntil": "2027-12-31",
            "availability": product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            "itemCondition": "https://schema.org/NewCondition",
            "hasMerchantReturnPolicy": {
                "@type": "MerchantReturnPolicy",
                "applicableCountry": "BD",
                "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
                "merchantReturnDays": 7,
                "returnMethod": "https://schema.org/ReturnByMail",
                "returnFees": "https://schema.org/FreeReturn"
            },
            "shippingDetails": {
                "@type": "OfferShippingDetails",
                "shippingRate": {
                    "@type": "MonetaryAmount",
                    "value": "70",
                    "currency": "BDT"
                },
                "shippingDestination": {
                    "@type": "DefinedRegion",
                    "addressCountry": "BD"
                },
                "deliveryTime": {
                    "@type": "ShippingDeliveryTime",
                    "handlingTime": {
                        "@type": "QuantitativeValue",
                        "minValue": 0,
                        "maxValue": 1,
                        "unitCode": "DAY"
                    },
                    "transitTime": {
                        "@type": "QuantitativeValue",
                        "minValue": 1,
                        "maxValue": 3,
                        "unitCode": "DAY"
                    }
                }
            }
        }
    };

    // Breadcrumb JSON-LD
    const breadcrumbLd = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": siteUrl },
            product.category && { "@type": "ListItem", "position": 2, "name": product.category.name, "item": `${siteUrl}/category/${product.category.slug}` },
            { "@type": "ListItem", "position": 3, "name": product.name, "item": `${siteUrl}/product/${product.slug}` }
        ].filter(Boolean)
    };

    // FAQ Schema for AI GEO (Generative Engine Optimization) & Google Rich Snippets
    let faqsList = [
        {
            q: `${product.name} কি আসল এবং অরিজিনাল?`,
            a: `জি হ্যাঁ! Pashora Shop-এ শতভাগ অথেন্টিক এবং কোয়ালিটি টেস্টেড পণ্য সরবরাহ করা হয়।`
        },
        {
            q: `ক্যাশ অন ডেলিভারি এবং পার্সেল চেক করার সুবিধা আছে কি?`,
            a: `অবশ্যই! সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা রয়েছে। ডেলিভারি ম্যানের সামনে প্যাকেট খুলে চেক করে তারপর মূল্য পরিশোধ করতে পারবেন।`
        },
        {
            q: `ডেলিভারি চার্জ কত এবং কতদিনে পাবো?`,
            a: `ঢাকা সিটির ভেতরে ডেলিভারি চার্জ মাত্র ৭০ টাকা (২৪-৪৮ ঘণ্টার মধ্যে ডেলিভারি) এবং ঢাকার বাইরে ১৩০ টাকা (২-৩ দিনের মধ্যে হোম ডেলিভারি)।`
        }
    ];

    if (product.faqs) {
        try {
            const parsedFaqs = typeof product.faqs === "string" ? JSON.parse(product.faqs) : product.faqs;
            if (Array.isArray(parsedFaqs) && parsedFaqs.length > 0) {
                faqsList = parsedFaqs.map(f => ({
                    q: f.q || f.question || f.title,
                    a: f.a || f.answer || f.desc
                })).filter(f => f.q && f.a);
            }
        } catch { }
    }

    const faqLd = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": faqsList.map(item => ({
            "@type": "Question",
            "name": item.q,
            "acceptedAnswer": {
                "@type": "Answer",
                "text": item.a
            }
        }))
    };

    return (
        <div className="container px-4 py-4 md:px-6 md:py-8 pb-24 md:pb-12 max-w-7xl mx-auto">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
            />

            {/* Breadcrumb Navigation (Shobkichu Style) */}
            <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-xs text-gray-500 overflow-x-auto no-scrollbar py-1">
                <Link href="/" className="hover:text-emerald-700 transition-colors shrink-0">হোম</Link>
                <span>/</span>
                {product.category && (
                    <>
                        <Link href={`/category/${product.category.slug}`} className="hover:text-emerald-700 transition-colors shrink-0">
                            {product.category.name}
                        </Link>
                        <span>/</span>
                    </>
                )}
                {product.subcategoryGroup && (
                    <>
                        <Link href={`/category/${product.category?.slug}/${product.subcategoryGroup.slug}`} className="hover:text-emerald-700 transition-colors shrink-0">
                            {product.subcategoryGroup.name}
                        </Link>
                        <span>/</span>
                    </>
                )}
                {product.subcategoryItem && (
                    <>
                        <Link href={`/category/${product.category?.slug}/${product.subcategoryGroup?.slug}/${product.subcategoryItem.slug}`} className="hover:text-emerald-700 transition-colors shrink-0">
                            {product.subcategoryItem.name}
                        </Link>
                        <span>/</span>
                    </>
                )}
                <span className="text-gray-900 font-medium truncate max-w-xs sm:max-w-md">{product.name}</span>
            </nav>
            <ProductView product={product} />

            <ProductReviews productId={product.id} />

            <RelatedProducts
                categoryId={product.categoryId}
                currentProductId={product.id}
            />
        </div>
    );
}

import { getSiteUrl } from "@/lib/siteUrl";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ShopClient from "../../shop/ShopClient";
import { Loader2 } from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata(props) {
    const params = await props.params;
    const { slug } = params;
    const siteUrl = getSiteUrl();

    if (!slug) return { title: "Category Not Found | Pashora Shop" };

    const category = await prisma.category.findUnique({
        where: { slug }
    });

    if (!category) return { title: "Category Not Found | Pashora Shop" };

    const title = `${category.name} কালেকশন | Best Price in BD | Pashora Shop`;
    const description = `বাংলাদেশে সেরা দামে অরিজিনাল ${category.name} কালেকশন কিনুন। ক্যাশ অন ডেলিভারি ও দ্রুত হোম ডেলিভারি সুবিধা Pashora Shop-এ।`;
    const canonical = `${siteUrl}/category/${slug}`;
    const rawCatImg = category.image ? (category.image.includes("res.cloudinary.com") ? category.image.replace(/\.webp($|\?)/i, ".jpg$1") : category.image) : null;
    const ogImg = rawCatImg
        ? (rawCatImg.startsWith("http") ? rawCatImg : `${siteUrl}${rawCatImg.startsWith("/") ? "" : "/"}${rawCatImg}`)
        : `${siteUrl}/logo.png`;

    return {
        title,
        description,
        alternates: { canonical },
        openGraph: {
            title,
            description,
            url: canonical,
            siteName: "Pashora Shop",
            images: [{ url: ogImg, width: 1200, height: 630, alt: `${category.name} - Pashora Shop` }],
            locale: "bn_BD",
            type: "website",
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [ogImg],
        }
    };
}

export default async function CategoryPage(props) {
    const params = await props.params;
    const { slug } = params;

    if (!slug) notFound();

    const category = await prisma.category.findUnique({
        where: { slug }
    });

    if (!category || !category.isActive) {
        notFound();
    }

    const siteUrl = getSiteUrl();

    // Fetch products for ItemList Structured Data
    const products = await prisma.product.findMany({
        where: { categoryId: category.id, isActive: true },
        select: { name: true, slug: true },
        take: 24,
        orderBy: { createdAt: "desc" }
    });

    const itemListJsonLd = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": `${category.name} Collection`,
        "numberOfItems": products.length,
        "itemListElement": products.map((p, i) => ({
            "@type": "ListItem",
            "position": i + 1,
            "url": `${siteUrl}/product/${p.slug}`,
            "name": p.name
        }))
    };

    const breadcrumbLd = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "হোম", "item": siteUrl },
            { "@type": "ListItem", "position": 2, "name": category.name, "item": `${siteUrl}/category/${category.slug}` }
        ]
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
            />
            <Suspense fallback={
                <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
                </div>
            }>
                <ShopClient initialCategoryId={category.id} />
            </Suspense>
        </>
    );
}

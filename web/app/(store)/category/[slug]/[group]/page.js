import { getSiteUrl } from "@/lib/siteUrl";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ShopClient from "../../../shop/ShopClient";
import { Loader2 } from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata(props) {
    const params = await props.params;
    const { slug, group } = params;
    const siteUrl = getSiteUrl();

    if (!slug || !group) return { title: "Category Not Found | Pashora Shop" };

    const category = await prisma.category.findUnique({ where: { slug } });
    const subcategoryGroup = await prisma.subcategoryGroup.findUnique({ where: { slug: group } });

    if (!category || !subcategoryGroup) return { title: "Category Not Found | Pashora Shop" };

    const title = `${subcategoryGroup.name} - ${category.name} | Pashora Shop`;
    const description = `Browse our exclusive ${subcategoryGroup.name} collection in ${category.name} at Pashora Shop. Best price, 100% authentic products, and Cash on Delivery in Bangladesh.`;
    const canonical = `${siteUrl}/category/${slug}/${group}`;

    return {
        title,
        description,
        alternates: { canonical },
        openGraph: {
            title,
            description,
            url: canonical,
            siteName: "Pashora Shop",
            images: [{ url: `${siteUrl}/logo.png`, width: 1200, height: 630, alt: `${subcategoryGroup.name} - Pashora Shop` }],
            locale: "bn_BD",
            type: "website",
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [`${siteUrl}/logo.png`],
        }
    };
}

export default async function SubcategoryGroupPage(props) {
    const params = await props.params;
    const { slug, group } = params;

    if (!slug || !group) notFound();

    const category = await prisma.category.findUnique({
        where: { slug }
    });

    if (!category || !category.isActive) notFound();

    const subcategoryGroup = await prisma.subcategoryGroup.findFirst({
        where: {
            slug: group,
            categoryId: category.id,
            isActive: true
        }
    });

    if (!subcategoryGroup) notFound();

    const siteUrl = getSiteUrl();

    // Fetch products for ItemList Structured Data
    const products = await prisma.product.findMany({
        where: { subcategoryGroupId: subcategoryGroup.id, isActive: true },
        select: { name: true, slug: true },
        take: 24,
        orderBy: { createdAt: "desc" }
    });

    const itemListJsonLd = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": `${subcategoryGroup.name} - ${category.name} Collection`,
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
            { "@type": "ListItem", "position": 2, "name": category.name, "item": `${siteUrl}/category/${category.slug}` },
            { "@type": "ListItem", "position": 3, "name": subcategoryGroup.name, "item": `${siteUrl}/category/${category.slug}/${subcategoryGroup.slug}` }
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
                <ShopClient initialCategoryId={category.id} initialSubGroupId={subcategoryGroup.id} />
            </Suspense>
        </>
    );
}

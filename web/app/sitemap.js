import { getSiteUrl } from "@/lib/siteUrl";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap() {
    const baseUrl = getSiteUrl();

    // Static Core Pages
    const staticUrls = [
        { url: baseUrl, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
        { url: `${baseUrl}/shop`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
        { url: `${baseUrl}/new-arrivals`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
        { url: `${baseUrl}/flash-sale`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
        { url: `${baseUrl}/faq`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
        { url: `${baseUrl}/contact`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
        { url: `${baseUrl}/privacy-policy`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.4 },
        { url: `${baseUrl}/return-refund-policy`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
        { url: `${baseUrl}/terms`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.4 },
        { url: `${baseUrl}/track`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    ];

    try {
        // 1. Fetch all active products
        const products = await prisma.product.findMany({
            where: { isActive: true },
            select: { slug: true, updatedAt: true }
        });

        const productUrls = products.map((p) => ({
            url: `${baseUrl}/product/${p.slug}`,
            lastModified: p.updatedAt,
            changeFrequency: 'daily',
            priority: 0.8,
        }));

        // 2. Fetch all active categories with Subcategory Groups and Items
        const categories = await prisma.category.findMany({
            where: { isActive: true },
            include: {
                subcategoryGroups: {
                    where: { isActive: true },
                    include: {
                        items: { where: { isActive: true } }
                    }
                }
            }
        });

        const categoryUrls = [];
        for (const cat of categories) {
            categoryUrls.push({
                url: `${baseUrl}/category/${cat.slug}`,
                lastModified: cat.updatedAt,
                changeFrequency: 'weekly',
                priority: 0.7,
            });

            if (cat.subcategoryGroups) {
                for (const group of cat.subcategoryGroups) {
                    categoryUrls.push({
                        url: `${baseUrl}/category/${cat.slug}/${group.slug}`,
                        lastModified: group.updatedAt,
                        changeFrequency: 'weekly',
                        priority: 0.7,
                    });

                    if (group.items) {
                        for (const item of group.items) {
                            categoryUrls.push({
                                url: `${baseUrl}/category/${cat.slug}/${group.slug}/${item.slug}`,
                                lastModified: item.updatedAt,
                                changeFrequency: 'weekly',
                                priority: 0.6,
                            });
                        }
                    }
                }
            }
        }

        // 3. Fetch all active landing pages
        const landingPages = await prisma.landingPage.findMany({
            where: { isActive: true },
            select: { slug: true, updatedAt: true }
        });

        const lpUrls = landingPages.map((lp) => ({
            url: `${baseUrl}/lp/${lp.slug}`,
            lastModified: lp.updatedAt,
            changeFrequency: 'daily',
            priority: 0.8,
        }));

        return [...staticUrls, ...categoryUrls, ...productUrls, ...lpUrls];
    } catch (error) {
        console.error("Sitemap generation failed:", error.message);
        return staticUrls;
    }
}

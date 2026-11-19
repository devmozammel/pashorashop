const fs = require('fs');
const path = require('path');

console.log("Applying Enterprise-Grade SEO Across All Pages...");

// 1. Update app/(store)/category/[slug]/page.js
const catPath = path.resolve(__dirname, '../app/(store)/category/[slug]/page.js');
let catCode = fs.readFileSync(catPath, 'utf8');

const newCatMetadata = `export async function generateMetadata(props) {
    const params = await props.params;
    const { slug } = params;
    const siteUrl = getSiteUrl();

    if (!slug) return { title: "Category Not Found | Pashora Shop" };

    const category = await prisma.category.findUnique({
        where: { slug }
    });

    if (!category) return { title: "Category Not Found | Pashora Shop" };

    const title = \`\${category.name} কালেকশন | Best Price in BD | Pashora Shop\`;
    const description = \`বাংলাদেশে সেরা দামে অরিজিনাল \${category.name} কালেকশন কিনুন। ক্যাশ অন ডেলিভারি ও দ্রুত হোম ডেলিভারি সুবিধা Pashora Shop-এ।\`;
    const canonical = \`\${siteUrl}/category/\${slug}\`;

    return {
        title,
        description,
        alternates: { canonical },
        openGraph: {
            title,
            description,
            url: canonical,
            siteName: "Pashora Shop",
            images: [{ url: \`\${siteUrl}/logo.png\`, width: 1200, height: 630, alt: \`\${category.name} - Pashora Shop\` }],
            locale: "bn_BD",
            type: "website",
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [\`\${siteUrl}/logo.png\`],
        }
    };
}`;

catCode = catCode.replace(/export async function generateMetadata\(props\) \{[\s\S]*?return \{[\s\S]*?\};?\s*\}/, newCatMetadata);
fs.writeFileSync(catPath, catCode, 'utf8');
console.log("[OK] Updated app/(store)/category/[slug]/page.js");

// 2. Update app/(store)/category/[slug]/[group]/page.js
const subGroupPath = path.resolve(__dirname, '../app/(store)/category/[slug]/[group]/page.js');
let subGroupCode = fs.readFileSync(subGroupPath, 'utf8');

const newSubGroupMetadata = `export async function generateMetadata(props) {
    const params = await props.params;
    const { slug, group } = params;
    const siteUrl = getSiteUrl();

    if (!slug || !group) return { title: "Category Not Found | Pashora Shop" };

    const category = await prisma.category.findUnique({ where: { slug } });
    const subcategoryGroup = await prisma.subcategoryGroup.findUnique({ where: { slug: group } });

    if (!category || !subcategoryGroup) return { title: "Category Not Found | Pashora Shop" };

    const title = \`\${subcategoryGroup.name} - \${category.name} | Pashora Shop\`;
    const description = \`Browse our exclusive \${subcategoryGroup.name} collection in \${category.name} at Pashora Shop. Best price, 100% authentic products, and Cash on Delivery in Bangladesh.\`;
    const canonical = \`\${siteUrl}/category/\${slug}/\${group}\`;

    return {
        title,
        description,
        alternates: { canonical },
        openGraph: {
            title,
            description,
            url: canonical,
            siteName: "Pashora Shop",
            images: [{ url: \`\${siteUrl}/logo.png\`, width: 1200, height: 630, alt: \`\${subcategoryGroup.name} - Pashora Shop\` }],
            locale: "bn_BD",
            type: "website",
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [\`\${siteUrl}/logo.png\`],
        }
    };
}`;

if (!subGroupCode.includes('import { getSiteUrl }')) {
    subGroupCode = `import { getSiteUrl } from "@/lib/siteUrl";\n` + subGroupCode;
}
subGroupCode = subGroupCode.replace(/export async function generateMetadata\(props\) \{[\s\S]*?return \{[\s\S]*?\};?\s*\}/, newSubGroupMetadata);
fs.writeFileSync(subGroupPath, subGroupCode, 'utf8');
console.log("[OK] Updated app/(store)/category/[slug]/[group]/page.js");

// 3. Update app/(store)/category/[slug]/[group]/[item]/page.js
const subItemPath = path.resolve(__dirname, '../app/(store)/category/[slug]/[group]/[item]/page.js');
let subItemCode = fs.readFileSync(subItemPath, 'utf8');

const newSubItemMetadata = `export async function generateMetadata(props) {
    const params = await props.params;
    const { slug, group, item } = params;
    const siteUrl = getSiteUrl();

    if (!slug || !group || !item) return { title: "Item Not Found | Pashora Shop" };

    const category = await prisma.category.findUnique({ where: { slug } });
    const subcategoryGroup = await prisma.subcategoryGroup.findUnique({ where: { slug: group } });
    const subcategoryItem = await prisma.subcategoryItem.findUnique({ where: { slug: item } });

    if (!category || !subcategoryGroup || !subcategoryItem) return { title: "Item Not Found | Pashora Shop" };

    const title = \`\${subcategoryItem.name} - \${subcategoryGroup.name} | Pashora Shop\`;
    const description = \`Shop \${subcategoryItem.name} collection at Pashora Shop. Best price, cash on delivery, and 100% authentic quality.\`;
    const canonical = \`\${siteUrl}/category/\${slug}/\${group}/\${item}\`;

    return {
        title,
        description,
        alternates: { canonical },
        openGraph: {
            title,
            description,
            url: canonical,
            siteName: "Pashora Shop",
            images: [{ url: \`\${siteUrl}/logo.png\`, width: 1200, height: 630, alt: \`\${subcategoryItem.name} - Pashora Shop\` }],
            locale: "bn_BD",
            type: "website",
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [\`\${siteUrl}/logo.png\`],
        }
    };
}`;

if (!subItemCode.includes('import { getSiteUrl }')) {
    subItemCode = `import { getSiteUrl } from "@/lib/siteUrl";\n` + subItemCode;
}
subItemCode = subItemCode.replace(/export async function generateMetadata\(props\) \{[\s\S]*?return \{[\s\S]*?\};?\s*\}/, newSubItemMetadata);
fs.writeFileSync(subItemPath, subItemCode, 'utf8');
console.log("[OK] Updated app/(store)/category/[slug]/[group]/[item]/page.js");

// 4. Update app/(store)/shop/page.js
const shopPath = path.resolve(__dirname, '../app/(store)/shop/page.js');
let shopCode = fs.readFileSync(shopPath, 'utf8');

const newShopMetadata = `export async function generateMetadata(props) {
    const searchParams = await props.searchParams;
    const categoryId = searchParams.categoryId;
    const subGroupId = searchParams.subGroupId;
    const subItemId = searchParams.subItemId;
    const siteUrl = getSiteUrl();

    let title = "সকল পণ্য কিনুন | Shop All Products | Pashora Shop";
    let description = "পাশোরা শপের সব ধরনের ট্রেন্ডি ও প্রিমিয়াম পণ্যের বিশাল কালেকশন। গ্যাজেট, ফ্যাশন ও হোম অ্যাপ্লায়েন্স সেরা দামে কিনুন। ক্যাশ অন ডেলিভারি সুবিধা।";
    let canonical = \`\${siteUrl}/shop\`;

    try {
        if (subItemId) {
            const subItem = await prisma.subcategoryItem.findUnique({
                where: { id: subItemId },
                include: { group: true }
            });
            if (subItem) {
                title = \`\${subItem.name} - \${subItem.group?.name || ""} | Pashora Shop\`;
                description = \`Browse our exclusive \${subItem.name} collection at Pashora Shop. Best price, cash on delivery, and 100% authentic quality.\`;
                canonical = \`\${siteUrl}/shop?categoryId=\${categoryId}&subGroupId=\${subGroupId}&subItemId=\${subItemId}\`;
            }
        } else if (subGroupId) {
            const subGroup = await prisma.subcategoryGroup.findUnique({
                where: { id: subGroupId },
                include: { category: true }
            });
            if (subGroup) {
                title = \`\${subGroup.name} - \${subGroup.category?.name || ""} | Pashora Shop\`;
                description = \`Browse our exclusive \${subGroup.name} collection at Pashora Shop. Best price, cash on delivery, and 100% authentic quality.\`;
                canonical = \`\${siteUrl}/shop?categoryId=\${categoryId}&subGroupId=\${subGroupId}\`;
            }
        } else if (categoryId) {
            const category = await prisma.category.findUnique({ where: { id: categoryId } });
            if (category) {
                title = \`\${category.name} Collection | Pashora Shop\`;
                description = \`Browse our exclusive \${category.name} collection at Pashora Shop. Best price, cash on delivery, and 100% authentic quality.\`;
                canonical = \`\${siteUrl}/shop?categoryId=\${categoryId}\`;
            }
        }
    } catch (e) {
        console.error("Metadata Generation Error:", e.message);
    }

    return {
        title,
        description,
        alternates: {
            canonical
        },
        openGraph: {
            title,
            description,
            url: canonical,
            siteName: "Pashora Shop",
            images: [{ url: \`\${siteUrl}/logo.png\`, width: 1200, height: 630, alt: "Pashora Shop" }],
            locale: "bn_BD",
            type: "website",
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [\`\${siteUrl}/logo.png\`],
        }
    };
}`;

shopCode = shopCode.replace(/export async function generateMetadata\(props\) \{[\s\S]*?return \{[\s\S]*?\};?\s*\}/, newShopMetadata);
fs.writeFileSync(shopPath, shopCode, 'utf8');
console.log("[OK] Updated app/(store)/shop/page.js");

// 5. Update app/lp/[slug]/page.js
const lpPath = path.resolve(__dirname, '../app/lp/[slug]/page.js');
let lpCode = fs.readFileSync(lpPath, 'utf8');

const newLpMetadata = `export async function generateMetadata({ params }) {
    try {
        const { getSiteUrl } = await import("@/lib/siteUrl");
        const siteUrl = getSiteUrl();
        let { slug } = await params;
        if (slug) slug = slug.replace(/\\.+$/, "");
        let page = await prisma.landingPage.findUnique({ where: { slug } });
        if (!page) {
            const p = await prisma.product.findUnique({ where: { slug }, select: { name: true, shortDesc: true } });
            if (p) {
                const title = \`\${p.name} | সেরা অফার | Pashora Shop\`;
                const desc = p.shortDesc || "অরিজিনাল কোয়ালিটি ও ক্যাশ অন ডেলিভারি সুবিধায় সেরা দামে কিনুন Pashora Shop-এ।";
                return {
                    title,
                    description: desc,
                    alternates: { canonical: \`\${siteUrl}/lp/\${slug}\` },
                    openGraph: {
                        title,
                        description: desc,
                        url: \`\${siteUrl}/lp/\${slug}\`,
                        siteName: "Pashora Shop",
                        images: [{ url: \`\${siteUrl}/logo.png\`, width: 1200, height: 630, alt: title }],
                        locale: "bn_BD",
                        type: "website"
                    }
                };
            }
        }
        if (!page) return { title: "Special Offer | Pashora Shop" };
        const title = \`\${page.heroTitle || page.title} | সেরা অফার | Pashora Shop\`;
        const desc = page.heroDescription || "পাশোরা শপের এক্সক্লুসিভ অফারে প্রিমিয়াম পণ্য কিনুন। সারাদেশে ক্যাশ অন ডেলিভারি।";
        return {
            title,
            description: desc,
            alternates: { canonical: \`\${siteUrl}/lp/\${slug}\` },
            openGraph: {
                title,
                description: desc,
                url: \`\${siteUrl}/lp/\${slug}\`,
                siteName: "Pashora Shop",
                images: [{ url: \`\${siteUrl}/logo.png\`, width: 1200, height: 630, alt: title }],
                locale: "bn_BD",
                type: "website"
            }
        };
    } catch {
        return { title: "Special Offer | Pashora Shop" };
    }
}`;

lpCode = lpCode.replace(/export async function generateMetadata\(\{ params \}\) \{[\s\S]*?return \{ title: "Landing Page" \};[\s\S]*?\}/, newLpMetadata);
fs.writeFileSync(lpPath, lpCode, 'utf8');
console.log("[OK] Updated app/lp/[slug]/page.js");

// 6. Update app/faq/page.js with FAQPage Schema.org
const faqPath = path.resolve(__dirname, '../app/faq/page.js');
let faqCode = fs.readFileSync(faqPath, 'utf8');

const faqJsonLdScript = `
    const faqJsonLd = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": faqs.map(item => ({
            "@type": "Question",
            "name": item.q,
            "acceptedAnswer": {
                "@type": "Answer",
                "text": item.a
            }
        }))
    };
`;

if (!faqCode.includes('FAQPage')) {
    faqCode = faqCode.replace('return (', `${faqJsonLdScript}\n    return (\n        <>\n            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />`);
    faqCode = faqCode.replace(/<\/div>\s*\);\s*\}\s*$/, '</div>\n        </>\n    );\n}');
    fs.writeFileSync(faqPath, faqCode, 'utf8');
    console.log("[OK] Updated app/faq/page.js with FAQPage JSON-LD");
}

// 7. Update app/sitemap.js to include Category + Subcategory Group + Subcategory Item Hierarchy
const sitemapPath = path.resolve(__dirname, '../app/sitemap.js');
const newSitemapCode = `import { getSiteUrl } from "@/lib/siteUrl";
import { prisma } from "@/lib/prisma";

export default async function sitemap() {
    const baseUrl = getSiteUrl();

    // Static Core Pages
    const staticUrls = [
        { url: baseUrl, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
        { url: \`\${baseUrl}/shop\`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
        { url: \`\${baseUrl}/new-arrivals\`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
        { url: \`\${baseUrl}/flash-sale\`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
        { url: \`\${baseUrl}/faq\`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
        { url: \`\${baseUrl}/contact\`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
        { url: \`\${baseUrl}/privacy-policy\`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.4 },
        { url: \`\${baseUrl}/return-refund-policy\`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
        { url: \`\${baseUrl}/terms\`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.4 },
        { url: \`\${baseUrl}/track\`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    ];

    try {
        // 1. Fetch all active products
        const products = await prisma.product.findMany({
            where: { isActive: true },
            select: { slug: true, updatedAt: true }
        });

        const productUrls = products.map((p) => ({
            url: \`\${baseUrl}/product/\${p.slug}\`,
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
                url: \`\${baseUrl}/category/\${cat.slug}\`,
                lastModified: cat.updatedAt,
                changeFrequency: 'weekly',
                priority: 0.7,
            });

            if (cat.subcategoryGroups) {
                for (const group of cat.subcategoryGroups) {
                    categoryUrls.push({
                        url: \`\${baseUrl}/category/\${cat.slug}/\${group.slug}\`,
                        lastModified: group.updatedAt,
                        changeFrequency: 'weekly',
                        priority: 0.7,
                    });

                    if (group.items) {
                        for (const item of group.items) {
                            categoryUrls.push({
                                url: \`\${baseUrl}/category/\${cat.slug}/\${group.slug}/\${item.slug}\`,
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
            url: \`\${baseUrl}/lp/\${lp.slug}\`,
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
`;

fs.writeFileSync(sitemapPath, newSitemapCode, 'utf8');
console.log("[OK] Updated app/sitemap.js with full category/subcategory hierarchy");

// 8. Update app/robots.js
const robotsPath = path.resolve(__dirname, '../app/robots.js');
const newRobotsCode = `import { getSiteUrl } from "@/lib/siteUrl";

export default function robots() {
    const siteUrl = getSiteUrl();
    return {
        rules: [
            {
                userAgent: "*",
                allow: "/",
                disallow: [
                    "/admin/",
                    "/api/",
                    "/checkout",
                    "/account/",
                    "/cart",
                    "/wishlist",
                    "/my-orders",
                    "/order/",
                    "/order-success/",
                    "/*?*sort=*",
                    "/*?*minPrice=*",
                    "/*?*maxPrice=*",
                ],
            },
            {
                userAgent: "Googlebot",
                allow: "/",
                disallow: [
                    "/admin/",
                    "/api/",
                    "/checkout",
                    "/account/",
                    "/cart",
                    "/wishlist",
                    "/my-orders",
                    "/order/",
                    "/order-success/",
                    "/*?*sort=*",
                ],
            },
            {
                userAgent: "TikTokBot",
                allow: "/",
                disallow: [
                    "/admin/",
                    "/api/admin/",
                ],
            }
        ],
        sitemap: \`\${siteUrl}/sitemap.xml\`,
        host: siteUrl,
    };
}
`;
fs.writeFileSync(robotsPath, newRobotsCode, 'utf8');
console.log("[OK] Updated app/robots.js with crawler optimizations");

console.log("\n========================================");
console.log("Full-Site Enterprise SEO Update Completed Successfully!");
console.log("========================================\n");

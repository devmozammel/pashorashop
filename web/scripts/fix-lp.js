const fs = require('fs');
const path = require('path');

const lpPath = path.resolve(__dirname, '../app/lp/[slug]/page.js');
let lpContent = fs.readFileSync(lpPath, 'utf8');

const targetBroken = `export async function generateMetadata({ params }) {
    try {
        const { getSiteUrl } = await import("@/lib/siteUrl");
        const siteUrl = getSiteUrl();
        let { slug } = await params;
        if (slug) slug = slug.replace(/\\.+$/, "");
        let page = await prisma.landingPage.findUnique({ where: { slug } });
        if (!page) {
            const p = await prisma.product.findUnique({ where: { slug }, select: { name: true, shortDesc: true } });
            if (p) {
                const title = \`\${p.name
}`;

const properMetadata = `export async function generateMetadata({ params }) {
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
                const desc = p.shortDesc || "১০০% অরিজিনাল ও অথেন্টিক প্রোডাক্টের নিশ্চয়তা। ক্যাশ অন ডেলিভারি ও দ্রুত হোম ডেলিভারি।";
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

lpContent = lpContent.replace(targetBroken, properMetadata);
fs.writeFileSync(lpPath, lpContent, 'utf8');
console.log("Properly restored generateMetadata in lp/[slug]/page.js");

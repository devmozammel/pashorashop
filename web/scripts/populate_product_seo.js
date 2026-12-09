const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function stripHtml(html) {
    if (!html) return '';
    return String(html)
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/\s+/g, ' ')
        .trim();
}

async function main() {
    const products = await prisma.product.findMany({
        where: { isActive: true },
        include: { category: { select: { name: true } } }
    });

    console.log(`Found ${products.length} active products.`);
    let updatedCount = 0;

    for (const p of products) {
        const effectivePrice = p.salePrice || p.discountPrice || p.price || 0;
        const cleanDesc = stripHtml(p.description);
        const catName = p.category?.name || 'Gadgets';

        const updates = {};

        if (!p.shortDesc || !p.shortDesc.trim()) {
            updates.shortDesc = cleanDesc
                ? cleanDesc.slice(0, 155)
                : `${p.name} — ১০০% অরিজিনাল কোয়ালিটি ও সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা।`;
        }

        if (!p.metaTitle || !p.metaTitle.trim()) {
            const baseTitle = `${p.name} | সেরা দাম ৳${effectivePrice} | Pashora Shop`;
            updates.metaTitle = baseTitle.slice(0, 120);
        }

        if (!p.metaDescription || !p.metaDescription.trim()) {
            const snippet = cleanDesc ? cleanDesc.slice(0, 95) + ' ' : '';
            updates.metaDescription = `${snippet}${p.name} কিনুন মাত্র ৳${effectivePrice} টাকায়। সারাদেশে ক্যাশ অন ডেলিভারি ও দ্রুত হোম ডেলিভারি — Pashora Shop।`.slice(0, 160);
        }

        if (!p.metaKeywords || !p.metaKeywords.trim()) {
            updates.metaKeywords = [
                p.name,
                `${p.name} price in Bangladesh`,
                `${p.name} দাম কত`,
                catName,
                'Pashora Shop',
                'পাশোরা শপ',
                'online shopping Bangladesh',
                'cash on delivery'
            ].join(', ');
        }

        if (Object.keys(updates).length > 0) {
            await prisma.product.update({
                where: { id: p.id },
                data: updates
            });
            updatedCount++;
        }
    }

    console.log(`Updated SEO metadata for ${updatedCount} products.`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(() => prisma.$disconnect());

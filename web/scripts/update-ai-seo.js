const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

function generateSEO(product) {
    const rawName = product.name ? product.name.trim() : "পণ্য";
    const brand = "Pashora Shop";
    const categoryName = product.category?.name || "অনলাইন শপিং";

    // Clean name: remove trailing brands or pipe like " | Authentic Bazar"
    let cleanName = rawName
        .replace(/\s*\|\s*Authentic\s*Bazar.*$/i, "")
        .replace(/\s*-\s*Authentic\s*Bazar.*$/i, "")
        .replace(/\s*\|\s*Pashora.*$/i, "")
        .replace(/\s*-\s*Pashora.*$/i, "")
        .trim();

    // 1. Meta Title Formula (Optimized for Google SERP: 50-60 characters)
    let metaTitle = `${cleanName} - Best Price in BD | ${brand}`;
    if (metaTitle.length > 65) {
        metaTitle = `${cleanName.substring(0, 45)}... | ${brand}`;
    }

    // 2. Meta Description Formula (120-155 chars, high CTR with trust signals: COD, Authentic, Delivery)
    let metaDescription = `বাংলাদেশে ${cleanName} কিনুন সবচেয়ে সাশ্রয়ী দামে। ১০০% অরিজিনাল কোয়ালিটি, ক্যাশ অন ডেলিভারি ও দ্রুত হোম ডেলিভারি সুবিধা Pashora Shop-এ।`;
    if (metaDescription.length > 160) {
        metaDescription = `বাংলাদেশে ${cleanName.substring(0, 40)} কিনুন সেরা দামে। ১০০% অরিজিনাল, ক্যাশ অন ডেলিভারি ও ফাস্ট ডেলিভারি Pashora Shop-এ।`;
    }

    // 3. Meta Keywords (Bengali + English Search Intent combinations)
    const keywordsSet = new Set([
        cleanName,
        `${cleanName} price in bangladesh`,
        `${cleanName} দাম কত`,
        `buy ${cleanName} online bd`,
        `${cleanName} pashora`,
        categoryName,
        `${categoryName} price in bd`,
        "online shopping bangladesh",
        "cash on delivery bd",
        "pashora shop"
    ]);

    const metaKeywords = Array.from(keywordsSet).join(", ");

    return {
        metaTitle,
        metaDescription,
        metaKeywords
    };
}

async function run() {
    console.log("Starting AI SEO Audit & Update for Pashora Shop products...");

    const products = await prisma.product.findMany({
        include: {
            category: true
        }
    });

    console.log(`Auditing ${products.length} total products in database.`);

    let updatedCount = 0;

    for (const p of products) {
        const seo = generateSEO(p);

        // Check if current SEO needs updating (mismatched, authentic bazar, or missing)
        const currentTitle = p.metaTitle || "";
        const currentDesc = p.metaDescription || "";
        const currentKeywords = p.metaKeywords || "";

        const hasOldBrand = currentTitle.includes("Authentic Bazar") || currentDesc.includes("Authentic Bazar");
        const isMismatched = (p.name.toLowerCase().includes("earbud") && currentTitle.toLowerCase().includes("jersey")) ||
                             (p.name.toLowerCase().includes("car") && currentDesc.toLowerCase().includes("jersey")) ||
                             (p.name.toLowerCase().includes("lighter") && currentTitle.toLowerCase().includes("jersey"));
        const isMissing = !currentTitle || !currentDesc || !currentKeywords;

        // If it needs an upgrade or has issues
        if (hasOldBrand || isMismatched || isMissing || !currentKeywords) {
            await prisma.product.update({
                where: { id: p.id },
                data: {
                    metaTitle: seo.metaTitle,
                    metaDescription: seo.metaDescription,
                    metaKeywords: seo.metaKeywords
                }
            });
            updatedCount++;
            console.log(`[UPDATED] [${p.id}] ${p.name.substring(0, 40)} -> ${seo.metaTitle}`);
        }
    }

    console.log(`\n========================================`);
    console.log(`SEO Update Complete! Updated ${updatedCount} products.`);
    console.log(`========================================\n`);
}

run()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });

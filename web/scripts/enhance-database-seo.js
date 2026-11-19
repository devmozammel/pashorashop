const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

function cleanProductName(name) {
    if (!name) return "";
    return name
        .replace(/\s*\|\s*Authentic\s*Bazar.*$/i, "")
        .replace(/\s*-\s*Authentic\s*Bazar.*$/i, "")
        .replace(/\s*\|\s*Pashora.*$/i, "")
        .replace(/\s*-\s*Pashora.*$/i, "")
        .trim();
}

function generateCleanMeta(product) {
    const rawName = product.name ? product.name.trim() : "পণ্য";
    const brand = "Pashora Shop";
    const categoryName = product.category?.name || "অনলাইন শপিং";

    const clean = cleanProductName(rawName);

    // 1. Meta Title (Ideal length: 50-60 characters for desktop & mobile SERP)
    let baseForTitle = clean;
    if (baseForTitle.length > 45 && baseForTitle.includes("(")) {
        const withoutParen = baseForTitle.replace(/\s*\([^)]*\)/g, "").trim();
        if (withoutParen.length >= 15) baseForTitle = withoutParen;
    }

    let metaTitle = `${baseForTitle} | ${brand}`;
    if (metaTitle.length > 60) {
        const words = baseForTitle.split(" ");
        let truncated = "";
        for (const w of words) {
            if ((truncated + " " + w).trim().length + ` | ${brand}`.length <= 60) {
                truncated = (truncated + " " + w).trim();
            } else {
                break;
            }
        }
        metaTitle = `${truncated || baseForTitle.substring(0, 40)} | ${brand}`;
    }

    // 2. Meta Description (Ideal length: 140-155 characters, word-boundary safe, high CTR)
    let baseForDesc = clean;
    if (baseForDesc.includes("(")) {
        const withoutParen = baseForDesc.replace(/\s*\([^)]*\)/g, "").trim();
        if (withoutParen.length >= 15) baseForDesc = withoutParen;
    }

    let shortName = baseForDesc;
    if (shortName.length > 35) {
        const words = baseForDesc.split(" ");
        let build = "";
        for (const w of words) {
            if ((build + " " + w).trim().length <= 35) {
                build = (build + " " + w).trim();
            } else {
                break;
            }
        }
        shortName = build || baseForDesc.substring(0, 32);
    }

    const metaDescription = `বাংলাদেশে ${shortName} কিনুন সবচেয়ে সেরা দামে। ১০০% অরিজিনাল কোয়ালিটি, ক্যাশ অন ডেলিভারি ও দ্রুত হোম ডেলিভারি সুবিধা Pashora Shop-এ।`;

    // 3. Meta Keywords
    const keywordsSet = new Set([
        clean,
        `${clean} price in bd`,
        `${clean} দাম কত`,
        `buy ${clean} online bangladesh`,
        `${clean} pashora`,
        categoryName,
        `${categoryName} price in bd`,
        "online shopping bangladesh",
        "cash on delivery bd",
        "pashora shop",
        "পাশোরা শপ"
    ]);

    const metaKeywords = Array.from(keywordsSet).join(", ");

    return {
        cleanName: clean,
        metaTitle,
        metaDescription,
        metaKeywords
    };
}

async function run() {
    console.log("Starting Enterprise SEO Upgrade for Database Products...");

    const products = await prisma.product.findMany({
        include: {
            category: true
        }
    });

    console.log(`Auditing ${products.length} products...`);
    let updatedCount = 0;
    let nameCleanedCount = 0;

    for (const p of products) {
        const seo = generateCleanMeta(p);
        let needsNameUpdate = false;
        let newName = p.name;
        let newShortDesc = p.shortDesc;
        let newDesc = p.description;

        if (p.name && (p.name.includes("Authentic Bazar") || p.name.includes("| Pashora") || p.name.includes("- Pashora"))) {
            newName = seo.cleanName;
            needsNameUpdate = true;
        }

        if (newShortDesc && newShortDesc.includes("Authentic Bazar")) {
            newShortDesc = newShortDesc.replace(/Authentic\s*Bazar/gi, "Pashora Shop");
            needsNameUpdate = true;
        }

        if (newDesc && newDesc.includes("Authentic Bazar")) {
            newDesc = newDesc.replace(/Authentic\s*Bazar/gi, "Pashora Shop");
            needsNameUpdate = true;
        }

        // Always upgrade metaTitle, metaDescription and metaKeywords to the clean, non-truncated format
        await prisma.product.update({
            where: { id: p.id },
            data: {
                ...(needsNameUpdate ? { name: newName, shortDesc: newShortDesc, description: newDesc } : {}),
                metaTitle: seo.metaTitle,
                metaDescription: seo.metaDescription,
                metaKeywords: seo.metaKeywords
            }
        });

        if (needsNameUpdate) nameCleanedCount++;
        updatedCount++;
    }

    console.log(`\n========================================`);
    console.log(`Successfully updated SEO for ${updatedCount} products!`);
    console.log(`Cleaned legacy branding from ${nameCleanedCount} products.`);
    console.log(`========================================\n`);
}

run()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });

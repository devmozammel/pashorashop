const { PrismaClient } = require("@prisma/client");
const fs = require("fs");
const path = require("path");

const prisma = new PrismaClient();

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.pashorashop.com";

// Load URL fallback map if available
const mapPath = path.resolve(__dirname, "shobkichu-cloudinary-map.json");
let fallbackMap = {};
if (fs.existsSync(mapPath)) {
    try {
        fallbackMap = JSON.parse(fs.readFileSync(mapPath, "utf8"));
    } catch (e) {
        fallbackMap = {};
    }
}

// Convert image URL to TikTok-compliant standard JPG and square 800x800 with white padding
function formatImageForTikTok(url) {
    if (!url) return "";
    let trimmed = String(url).trim();
    if (fallbackMap[trimmed]) {
        trimmed = fallbackMap[trimmed];
    }
    if (trimmed.includes("res.cloudinary.com")) {
        // Enforce .jpg extension (TikTok rejects .webp in feed crawlers)
        trimmed = trimmed.replace(/\.webp($|\?)/i, ".jpg$1");

        if (trimmed.includes("c_pad,w_800,h_800")) {
            if (!trimmed.includes("f_jpg")) {
                trimmed = trimmed.replace("c_pad,w_800,h_800", "c_pad,w_800,h_800,b_white,f_jpg");
            }
            return trimmed;
        }
        return trimmed.replace("/image/upload/", "/image/upload/c_pad,w_800,h_800,b_white,f_jpg/");
    }
    return trimmed;
}

function sanitizeForPolicy(text) {
    if (!text) return "";
    return text
        .replace(/\b9000W\b/gi, "Heavy Duty")
        .replace(/\b5000W\b/gi, "High Power")
        .replace(/\b2000W\b/gi, "Electric")
        .replace(/\b50000mAh\b/gi, "Ultra Battery")
        .replace(/\b30000mAh\b/gi, "High Capacity")
        .replace(/vampire blood/gi, "Vampire Aroma")
        .replace(/pre-workout/gi, "Fitness Nutrition")
        .replace(/pre workout/gi, "Fitness Nutrition")
        .trim();
}

function cleanText(text, maxLength = 5000) {
    if (!text) return "";
    let cleaned = String(text)
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        // Remove emojis and special symbol icons that cause TikTok marketing upload system errors
        .replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}]/gu, " ")
        .replace(/[✅❌⚡🧵👝✔📏💼✨👉•–—―]/g, " ")
        .replace(/\r?\n|\r/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    
    if (cleaned.length > maxLength) {
        cleaned = cleaned.substring(0, maxLength - 3) + "...";
    }
    return cleaned;
}

function detectGender(productName, categoryName) {
    const text = `${productName} ${categoryName}`.toLowerCase();
    if (text.includes("women") || text.includes("মহিলা") || text.includes("মেয়ে")) return "female";
    if (text.includes("men") || text.includes("পুরুষ") || text.includes("ছেলে")) return "male";
    return "unisex";
}

function detectAgeGroup(productName, categoryName) {
    const text = `${productName} ${categoryName}`.toLowerCase();
    if (text.includes("kids") || text.includes("baby") || text.includes("শিশু") || text.includes("বাচ্চা") || text.includes("খেলনা")) return "kids";
    return "adult";
}

function escapeCsv(val) {
    if (val === null || val === undefined || val === "") return '""';
    const str = String(val);
    if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return `"${str}"`;
}

function detectBrand(title) {
    const lower = title.toLowerCase();
    if (lower.includes("yc ")) return "YC";
    if (lower.includes("park avenue")) return "Park Avenue";
    if (lower.includes("kazi & kazi") || lower.includes("kazi and kazi")) return "Kazi & Kazi";
    if (lower.includes("everglow")) return "EverGlow";
    if (lower.includes("ven-dens")) return "Ven-Dens";
    if (lower.includes("lion japan") || lower.includes("shokubutsu")) return "Shokubutsu";
    if (lower.includes("frb")) return "FRB";
    if (lower.includes("cyxg")) return "CYXG";
    if (lower.includes("olyvis")) return "Olyvis";
    return "Pashora";
}

function getEnglishCategoryName(categoryName) {
    if (!categoryName) return "General";
    const name = categoryName.trim();
    const map = {
        "স্মার্ট গ্যাজেটস": "Smart Gadgets",
        "রাইস ও ইলেকট্রিক কুকার": "Kitchen Appliances",
        "দৈনন্দিন লাইফস্টাইল": "Daily Lifestyle",
        "সবকিছু কেয়ার ও স্কিনকেয়ার": "Skincare & Personal Care",
        "Men": "Men",
        "Women": "Women",
        "Kids": "Kids",
        "Sports": "Sports",
        "Home & Living": "Home & Living",
        "Phones & Gadgets": "Phones & Gadgets",
        "Gaming & PC Gear": "Gaming & PC Gear",
        "Bags & Backpacks": "Bags & Backpacks"
    };
    return map[name] || name;
}

function getGoogleCategory(productName, categoryName) {
    const text = `${productName} ${categoryName}`.toLowerCase();
    if (text.includes("earbud") || text.includes("headphone") || text.includes("neckband") || text.includes("audio") || text.includes("microphone") || text.includes("ইয়ারবাডস") || text.includes("হেডফোন")) {
        return "Electronics > Audio > Audio Components > Headphones & Headsets";
    }
    if (text.includes("flashlight") || text.includes("torch") || text.includes("lighter") || text.includes("fan") || text.includes("gadget") || text.includes("power bank") || text.includes("টর্চ") || text.includes("লাইট") || text.includes("গ্যাজেটস")) {
        return "Electronics";
    }
    if (text.includes("cooker") || text.includes("pot") || text.includes("blender") || text.includes("chopper") || text.includes("grinder") || text.includes("kitchen") || text.includes("কুকার") || text.includes("ব্লেন্ডার")) {
        return "Home & Garden > Kitchen & Dining > Kitchen Appliances";
    }
    if (text.includes("jersey") || text.includes("t-shirt") || text.includes("shirt") || text.includes("henley") || text.includes("waffle") || text.includes("pant") || text.includes("wallet") || text.includes("cloth") || text.includes("glove") || text.includes("টিশার্ট") || text.includes("পোশাক")) {
        return "Apparel & Accessories > Clothing";
    }
    if (text.includes("shaver") || text.includes("trimmer") || text.includes("শেভার") || text.includes("ট্রিমার")) {
        return "Health & Beauty > Personal Care > Shaving & Grooming";
    }
    if (text.includes("retinol") || text.includes("serum") || text.includes("cream") || text.includes("soap") || text.includes("cosmetic") || text.includes("skincare") || text.includes("sunscreen") || text.includes("face wash") || text.includes("স্কিনকেয়ার") || text.includes("ফেসওয়াশ")) {
        return "Health & Beauty > Personal Care > Cosmetics > Skin Care";
    }
    if (text.includes("perfume") || text.includes("attar") || text.includes("fragrance") || text.includes("পারফিউম") || text.includes("আতর")) {
        return "Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne";
    }
    if (text.includes("car") || text.includes("toy") || text.includes("combo pack") || text.includes("খেলনা")) {
        return "Toys & Games";
    }
    return "Home & Garden";
}

async function generateTikTokFeed() {
    console.log("Fetching active products from database...");
    
    const products = await prisma.product.findMany({
        where: { isActive: true },
        include: {
            productImages: { orderBy: { sortOrder: "asc" } },
            category: true,
            subcategoryGroup: true,
            variants: { where: { isActive: true } }
        },
        orderBy: { updatedAt: "desc" }
    });

    console.log(`Found ${products.length} active products in database.`);

    const headers = [
        "sku_id",
        "title",
        "description",
        "availability",
        "condition",
        "price",
        "sale_price",
        "link",
        "image_link",
        "additional_image_link",
        "brand",
        "product_type",
        "google_product_category",
        "age_group",
        "gender",
        "item_group_id",
        "custom_label_0"
    ];

    const rowsBDT = [headers.join(",")];
    const rowsUSD = [headers.join(",")];
    let skippedCount = 0;
    let includedCount = 0;
    const USD_RATE = 122; // 1 USD ~ 122 BDT

    for (const p of products) {
        // Skip mock/SEO preview or unreleased devices (e.g. iPhone 17) to prevent Counterfeit & Deceptive policy bans
        if (p.name.toLowerCase().includes("iphone 17") || p.name.toLowerCase().includes("specifications & features")) {
            console.log(`Skipping SEO preview product from ad catalog: [${p.id}] ${p.name}`);
            skippedCount++;
            continue;
        }

        let regularPrice = p.price || 0;
        let salePrice = p.salePrice || null;

        if (!regularPrice && p.variants && p.variants.length > 0) {
            const vWithPrice = p.variants.find(v => (v.price && v.price > 0) || (v.priceAdjustment && v.priceAdjustment > 0));
            if (vWithPrice) {
                regularPrice = vWithPrice.price || vWithPrice.priceAdjustment || 0;
                if (vWithPrice.salePrice && vWithPrice.salePrice > 0) {
                    salePrice = vWithPrice.salePrice;
                }
            }
        }

        if (!regularPrice || regularPrice <= 0) {
            console.log(`Skipping product without price: [${p.id}] ${p.name}`);
            skippedCount++;
            continue;
        }

        if (salePrice && salePrice >= regularPrice) {
            salePrice = null;
        }

        let primaryImage = null;
        let additionalImages = [];

        if (p.productImages && p.productImages.length > 0) {
            primaryImage = p.productImages[0].url;
            additionalImages = p.productImages.slice(1, 10).map(img => img.url);
        } else if (Array.isArray(p.images) && p.images.length > 0) {
            primaryImage = p.images[0];
            additionalImages = p.images.slice(1, 10);
        }

        if (!primaryImage) {
            console.log(`Skipping product without image: [${p.id}] ${p.name}`);
            skippedCount++;
            continue;
        }

        const formattedPrimaryImage = formatImageForTikTok(primaryImage);
        const formattedAdditionalImages = additionalImages.map(formatImageForTikTok);

        const title = cleanText(sanitizeForPolicy(p.name), 150);
        let desc = cleanText(sanitizeForPolicy(p.description || p.shortDesc), 4000);
        if (!desc || desc.length < 50) {
            desc = `${title}. Authentic product available at Pashora Shop. Premium quality with fast home delivery across Bangladesh and Cash on Delivery (COD).`;
        }

        const totalStock = p.variants && p.variants.length > 0 
            ? p.variants.reduce((acc, v) => acc + (v.stock || 0), 0) + (p.stock || 0)
            : (p.stock || 0);
        
        const availability = (totalStock > 0 || p.isPreOrder) ? "in stock" : "out of stock";
        const condition = "new";

        // BDT prices
        const priceBDT = `${Number(regularPrice).toFixed(2)} BDT`;
        const salePriceBDT = salePrice ? `${Number(salePrice).toFixed(2)} BDT` : "";

        // USD prices (in case TikTok catalog was created with USD currency)
        const priceUSD = `${(Number(regularPrice) / USD_RATE).toFixed(2)} USD`;
        const salePriceUSD = salePrice ? `${(Number(salePrice) / USD_RATE).toFixed(2)} USD` : "";

        const link = `${SITE_URL}/product/${p.slug}`;
        const brand = detectBrand(p.name);
        const productType = p.category ? getEnglishCategoryName(p.category.name) : "General";
        const googleCategory = getGoogleCategory(p.name, productType);
        const ageGroup = detectAgeGroup(p.name, productType);
        const gender = detectGender(p.name, productType);
        const itemGroupId = p.id;
        const customLabel = p.isFeatured ? "Featured" : (p.isHot ? "Hot" : (p.isFlashSale ? "FlashSale" : "Regular"));

        const baseRow = [
            escapeCsv(p.id),
            escapeCsv(title),
            escapeCsv(desc),
            escapeCsv(availability),
            escapeCsv(condition),
            // price and sale price will be inserted
        ];

        const tailRow = [
            escapeCsv(link),
            escapeCsv(formattedPrimaryImage),
            escapeCsv(formattedAdditionalImages.join(",")),
            escapeCsv(brand),
            escapeCsv(productType),
            escapeCsv(googleCategory),
            escapeCsv(ageGroup),
            escapeCsv(gender),
            escapeCsv(itemGroupId),
            escapeCsv(customLabel)
        ];

        rowsBDT.push([...baseRow, escapeCsv(priceBDT), escapeCsv(salePriceBDT), ...tailRow].join(","));
        rowsUSD.push([...baseRow, escapeCsv(priceUSD), escapeCsv(salePriceUSD), ...tailRow].join(","));
        includedCount++;
    }

    const csvContentBDT = rowsBDT.join("\r\n");
    const csvContentUSD = rowsUSD.join("\r\n");

    const rootPathBDT = path.resolve(__dirname, "../../../pashora_tiktok_catalog.csv");
    const publicPathBDT = path.resolve(__dirname, "../public/pashora_tiktok_catalog.csv");
    const rootPathUSD = path.resolve(__dirname, "../../../pashora_tiktok_catalog_usd.csv");
    const publicPathUSD = path.resolve(__dirname, "../public/pashora_tiktok_catalog_usd.csv");

    // Save clean UTF-8 (without BOM, matching TikTok standards)
    fs.writeFileSync(rootPathBDT, csvContentBDT, "utf8");
    fs.writeFileSync(publicPathBDT, csvContentBDT, "utf8");
    fs.writeFileSync(rootPathUSD, csvContentUSD, "utf8");
    fs.writeFileSync(publicPathUSD, csvContentUSD, "utf8");

    console.log(`\n========================================`);
    console.log(`TikTok Catalog Feeds Generated Successfully!`);
    console.log(`Total Products Included: ${includedCount}`);
    console.log(`Total Products Skipped: ${skippedCount}`);
    console.log(`BDT Catalog Saved: ${rootPathBDT}`);
    console.log(`USD Catalog Saved: ${rootPathUSD}`);
    console.log(`========================================\n`);
}

generateTikTokFeed()
    .catch((err) => {
        console.error("Error generating TikTok feed:", err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

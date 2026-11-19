import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function formatImageForTikTok(url) {
    if (!url) return "";
    let trimmed = String(url).trim();
    if (trimmed.includes("res.cloudinary.com")) {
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

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const requestedCurrency = (searchParams.get("currency") || "BDT").toUpperCase();
        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.pashorashop.com";
        const USD_RATE = 122;

        const products = await prisma.product.findMany({
            where: { isActive: true },
            include: {
                productImages: { orderBy: { sortOrder: "asc" } },
                category: true,
                variants: { where: { isActive: true } }
            },
            orderBy: { updatedAt: "desc" }
        });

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

        const rows = [headers.join(",")];

        const format = (searchParams.get("format") || "csv").toLowerCase();

        for (const p of products) {
            // Skip mock/SEO preview or unreleased devices (e.g. iPhone 17) to prevent Counterfeit & Deceptive policy bans
            if (p.name.toLowerCase().includes("iphone 17") || p.name.toLowerCase().includes("specifications & features")) {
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

            if (!regularPrice || regularPrice <= 0) continue;
            if (salePrice && salePrice >= regularPrice) salePrice = null;

            let primaryImage = null;
            let additionalImages = [];

            if (p.productImages && p.productImages.length > 0) {
                primaryImage = p.productImages[0].url;
                additionalImages = p.productImages.slice(1, 10).map(img => img.url);
            } else if (Array.isArray(p.images) && p.images.length > 0) {
                primaryImage = p.images[0];
                additionalImages = p.images.slice(1, 10);
            }

            if (!primaryImage) continue;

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

            let priceStr = `${Number(regularPrice).toFixed(2)} BDT`;
            let salePriceStr = salePrice ? `${Number(salePrice).toFixed(2)} BDT` : "";

            if (requestedCurrency === "USD") {
                priceStr = `${(Number(regularPrice) / USD_RATE).toFixed(2)} USD`;
                salePriceStr = salePrice ? `${(Number(salePrice) / USD_RATE).toFixed(2)} USD` : "";
            }

            const link = `${siteUrl}/product/${p.slug}`;
            const brand = detectBrand(p.name);
            const productType = p.category ? getEnglishCategoryName(p.category.name) : "General";
            const googleCategory = getGoogleCategory(p.name, productType);
            const ageGroup = detectAgeGroup(p.name, productType);
            const gender = detectGender(p.name, productType);
            const itemGroupId = p.id;
            const customLabel = p.isFeatured ? "Featured" : (p.isHot ? "Hot" : (p.isFlashSale ? "FlashSale" : "Regular"));

            const row = [
                escapeCsv(p.id),
                escapeCsv(title),
                escapeCsv(desc),
                escapeCsv(availability),
                escapeCsv(condition),
                escapeCsv(priceStr),
                escapeCsv(salePriceStr),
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

            rows.push(row.join(","));
        }

        if (format === "xml") {
            let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">\n<channel>\n<title>Pashora Shop TikTok Catalog</title>\n<link>' + siteUrl + '</link>\n<description>TikTok Product Catalog Feed</description>\n';
            for (let i = 1; i < rows.length; i++) {
                const cols = rows[i].split('","').map(c => c.replace(/^"|"$/g, ""));
                xml += `<item>
    <g:id>${cols[0]}</g:id>
    <g:title><![CDATA[${cols[1]}]]></g:title>
    <g:description><![CDATA[${cols[2]}]]></g:description>
    <g:availability>${cols[3]}</g:availability>
    <g:condition>${cols[4]}</g:condition>
    <g:price>${cols[5]}</g:price>
    ${cols[6] ? `<g:sale_price>${cols[6]}</g:sale_price>` : ""}
    <g:link>${cols[7]}</g:link>
    <g:image_link>${cols[8]}</g:image_link>
    <g:brand>${cols[10]}</g:brand>
    <g:product_type><![CDATA[${cols[11]}]]></g:product_type>
    <g:google_product_category><![CDATA[${cols[12]}]]></g:google_product_category>
</item>\n`;
            }
            xml += '</channel>\n</rss>';

            return new NextResponse(xml, {
                status: 200,
                headers: {
                    "Content-Type": "application/xml; charset=utf-8",
                    "Cache-Control": "no-cache, no-store, must-revalidate"
                }
            });
        }

        const csvContent = "\uFEFF" + rows.join("\r\n");

        return new NextResponse(csvContent, {
            status: 200,
            headers: {
                "Content-Type": "text/csv; charset=utf-8",
                "Content-Disposition": `inline; filename="pashora_tiktok_catalog_${requestedCurrency.toLowerCase()}.csv"`,
                "Cache-Control": "no-cache, no-store, must-revalidate"
            }
        });
    } catch (error) {
        console.error("TikTok Feed API Error:", error);
        return new NextResponse("Internal Server Error generating TikTok catalog feed", { status: 500 });
    }
}

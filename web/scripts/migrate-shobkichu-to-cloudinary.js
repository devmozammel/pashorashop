const { PrismaClient } = require("@prisma/client");
const cloudinary = require("cloudinary").v2;
const fs = require("fs");
const path = require("path");

const prisma = new PrismaClient();

// Load .env variables
const envPath = path.resolve(__dirname, "../.env");
if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf8");
    envContent.split(/\r?\n/).forEach(line => {
        const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
        if (match) {
            let val = match[2] || "";
            val = val.replace(/^['"](.*)['"]$/, "$1");
            process.env[match[1]] = val;
        }
    });
}

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || "fyxpjjdd",
    api_key: process.env.CLOUDINARY_API_KEY || "536536435396988",
    api_secret: process.env.CLOUDINARY_API_SECRET || "TyV8x-1qjxFGzZ62XkJAxsQV2Bg"
});

const cacheFilePath = path.resolve(__dirname, "shobkichu-cloudinary-map.json");

function loadCache() {
    if (fs.existsSync(cacheFilePath)) {
        try {
            return JSON.parse(fs.readFileSync(cacheFilePath, "utf8"));
        } catch (e) {
            return {};
        }
    }
    return {};
}

function saveCache(cache) {
    fs.writeFileSync(cacheFilePath, JSON.stringify(cache, null, 2), "utf8");
}

async function uploadToCloudinary(url, retries = 3) {
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            const res = await cloudinary.uploader.upload(url, {
                folder: "pashora-shop/products",
                resource_type: "image"
            });
            return res.secure_url;
        } catch (err) {
            console.error(`Attempt ${attempt} failed for ${url}:`, err.message);
            if (attempt === retries) throw err;
            await new Promise(r => setTimeout(r, 1000 * attempt));
        }
    }
}

async function main() {
    console.log("Starting Shobkichu -> Cloudinary Migration...");
    console.log(`Cloudinary Cloud: ${cloudinary.config().cloud_name}`);

    const cache = loadCache();
    console.log(`Loaded ${Object.keys(cache).length} cached URL mappings.`);

    // 1. Gather all product images from Prisma
    console.log("Fetching products and images from database...");
    const products = await prisma.product.findMany({
        include: {
            productImages: true
        }
    });

    const urlsToUpload = new Set();

    products.forEach(p => {
        if (p.productImages) {
            p.productImages.forEach(img => {
                if (img.url && img.url.includes("shobkichu.com.bd")) {
                    urlsToUpload.add(img.url.trim());
                }
            });
        }
        if (Array.isArray(p.images)) {
            p.images.forEach(u => {
                if (typeof u === "string" && u.includes("shobkichu.com.bd")) {
                    urlsToUpload.add(u.trim());
                }
            });
        }
    });

    console.log(`Found total unique Shobkichu URLs: ${urlsToUpload.size}`);

    // Filter out already uploaded URLs from cache
    const pendingUrls = Array.from(urlsToUpload).filter(url => !cache[url]);
    console.log(`Pending uploads needed: ${pendingUrls.length}`);

    // 2. Upload pending URLs in batches of 4
    const BATCH_SIZE = 4;
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < pendingUrls.length; i += BATCH_SIZE) {
        const batch = pendingUrls.slice(i, i + BATCH_SIZE);
        await Promise.all(
            batch.map(async (url) => {
                try {
                    const newUrl = await uploadToCloudinary(url);
                    cache[url] = newUrl;
                    successCount++;
                    console.log(`[${successCount}/${pendingUrls.length}] Uploaded: ${url.split("/").pop()} -> ${newUrl}`);
                } catch (e) {
                    console.error(`FAILED to upload ${url}:`, e.message);
                    failCount++;
                }
            })
        );
        saveCache(cache);
    }

    console.log(`Upload phase completed. Succeeded: ${successCount}, Failed: ${failCount}`);
    console.log(`Total mapped URLs in cache: ${Object.keys(cache).length}`);

    // 3. Update Database records
    console.log("\nUpdating database ProductImage records...");
    let updatedProductImageCount = 0;
    const allProductImages = await prisma.productImage.findMany({
        where: {
            url: { contains: "shobkichu.com.bd" }
        }
    });

    for (const img of allProductImages) {
        const cleanUrl = img.url.trim();
        if (cache[cleanUrl]) {
            await prisma.productImage.update({
                where: { id: img.id },
                data: { url: cache[cleanUrl] }
            });
            updatedProductImageCount++;
        }
    }
    console.log(`Updated ${updatedProductImageCount} ProductImage records in database.`);

    // 4. Update Product.images JSON field
    console.log("\nUpdating database Product.images JSON fields...");
    let updatedProductCount = 0;
    for (const p of products) {
        if (Array.isArray(p.images) && p.images.some(u => typeof u === "string" && u.includes("shobkichu.com.bd"))) {
            const updatedImages = p.images.map(u => {
                if (typeof u === "string" && cache[u.trim()]) {
                    return cache[u.trim()];
                }
                return u;
            });

            await prisma.product.update({
                where: { id: p.id },
                data: { images: updatedImages }
            });
            updatedProductCount++;
        }
    }
    console.log(`Updated ${updatedProductCount} Product records (images JSON field) in database.`);

    console.log("\nMigration completed successfully!");
}

main()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });

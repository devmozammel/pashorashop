const { PrismaClient } = require("@prisma/client");
const fs = require("fs");
const path = require("path");

const prisma = new PrismaClient();
const map = JSON.parse(fs.readFileSync(path.resolve(__dirname, "shobkichu-cloudinary-map.json"), "utf8"));

async function main() {
    console.log(`Loaded ${Object.keys(map).length} image mappings.`);

    // 1. Update ProductImage records
    console.log("Fetching ProductImages with shobkichu URLs...");
    const imagesToUpdate = await prisma.productImage.findMany({
        where: { url: { contains: "shobkichu" } },
        select: { id: true, url: true }
    });

    console.log(`Found ${imagesToUpdate.length} ProductImage rows to update.`);
    let updatedImages = 0;

    const BATCH_SIZE = 10;
    for (let i = 0; i < imagesToUpdate.length; i += BATCH_SIZE) {
        const batch = imagesToUpdate.slice(i, i + BATCH_SIZE);
        await Promise.all(
            batch.map(async (img) => {
                const target = map[img.url.trim()];
                if (target) {
                    await prisma.productImage.update({
                        where: { id: img.id },
                        data: { url: target }
                    });
                    updatedImages++;
                }
            })
        );
        console.log(`Updated images: ${updatedImages}/${imagesToUpdate.length}`);
    }

    // 2. Update Product.images JSON field
    console.log("\nFetching Products with shobkichu in images field...");
    const products = await prisma.product.findMany({
        select: { id: true, images: true }
    });

    let updatedProducts = 0;
    for (const p of products) {
        if (Array.isArray(p.images) && p.images.some(u => typeof u === "string" && u.includes("shobkichu"))) {
            const newImages = p.images.map(u => {
                if (typeof u === "string" && map[u.trim()]) {
                    return map[u.trim()];
                }
                return u;
            });
            await prisma.product.update({
                where: { id: p.id },
                data: { images: newImages }
            });
            updatedProducts++;
        }
    }
    console.log(`Updated ${updatedProducts} products (images JSON field).`);
    console.log("Database update completed!");
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());

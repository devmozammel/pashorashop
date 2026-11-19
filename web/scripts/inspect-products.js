const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
    const products = await prisma.product.findMany({
        where: { isActive: true },
        take: 5,
        include: {
            productImages: true,
            variants: true,
            category: true,
        }
    });

    console.log("Found", products.length, "sample products");
    for (const p of products) {
        console.log({
            id: p.id,
            name: p.name,
            slug: p.slug,
            price: p.price,
            salePrice: p.salePrice,
            stock: p.stock,
            imagesField: p.images,
            productImages: p.productImages,
            variantsCount: p.variants.length,
            category: p.category ? p.category.name : null
        });
    }
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());

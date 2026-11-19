const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
    const products = await prisma.product.findMany({
        where: {
            OR: [
                { name: { contains: "ফোল্ডেবল" } },
                { name: { contains: "Sunford Light" } },
                { name: { contains: "VEN-DENS" } },
                { name: { contains: "Prestige Electric Cooker" } },
                { name: { contains: "Unisex Henley" } }
            ]
        },
        select: {
            id: true,
            name: true,
            isFeatured: true,
            isHot: true,
            isFlashSale: true,
            category: { select: { name: true } }
        }
    });

    console.log("Matched products:");
    console.log(products);
}

main().catch(console.error).finally(() => prisma.$disconnect());

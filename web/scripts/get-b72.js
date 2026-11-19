const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const p = await prisma.product.findFirst({
        where: { name: { contains: 'B72' } },
        include: { productImages: true, variants: true, category: true }
    });
    console.log('Product ID:', p.id);
    console.log('Product Name:', p.name);
    console.log('Slug:', p.slug);
    console.log('Price:', p.price);
    console.log('Sale Price:', p.salePrice);
    console.log('Stock:', p.stock);
    console.log('Category:', p.category ? p.category.name : null);
    console.log('Images:', p.productImages.map(i => i.url));
    console.log('Description:\n', p.description);
}

main().catch(console.error).finally(() => prisma.$disconnect());

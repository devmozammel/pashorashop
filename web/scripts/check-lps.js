const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
    const lps = await prisma.landingPage.findMany({
        select: { id: true, title: true, slug: true }
    });
    console.log("Total landing pages in DB:", lps.length);
    lps.forEach(l => console.log(l.slug, "->", l.title));
}

main().catch(console.error).finally(() => prisma.$disconnect());

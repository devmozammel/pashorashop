const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const productSlugs = [
    'foldable-electric-travel-kettle-portable-water-heater',
    '2in1-premium-earbuds',
    '300-hour-unigar-ar-classic-necband',
    'sunford-light',
    'b72-b-true-wireless-bluetooth-earbuds'
  ];

  const products = [];
  for (const slug of productSlugs) {
    const p = await prisma.product.findUnique({ where: { slug } });
    if (p) products.push(p);
  }

  console.log(`Found ${products.length} products to link.`);

  const slugsToCreate = ['top-deals', 'mega-deals'];

  for (const slug of slugsToCreate) {
    let lp = await prisma.landingPage.findUnique({ where: { slug } });
    if (!lp) {
      lp = await prisma.landingPage.create({
        data: {
          slug,
          title: 'সেরা ৫টি গ্যাজেট ধামাকা মেগা অফার | Pashora Shop',
          heroTitle: 'সেরা ৫টি ট্রেন্ডিং গ্যাজেট এখন বিশেষ ছাড়ে!',
          heroDescription: 'ফোল্ডেবল কেটলি, টু-ইন-ওয়ান ইয়ারবাডস, ৩০০ ঘণ্টা নেকব্যান্ড, সানফোর্ড লাইট ও B72-B ইয়ারবাডস — আপনার পছন্দের পণ্য সিলেক্ট করে সরাসরি ক্যাশ অন ডেলিভারিতে অর্ডার করুন!',
          ctaText: 'পণ্য বেছে অর্ডার করুন',
          isActive: true,
          showTestimonials: true,
          countdownEnd: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        }
      });
      console.log(`Created landing page: ${slug}`);
    } else {
      console.log(`Landing page ${slug} already exists, updating...`);
      await prisma.landingPage.update({
        where: { id: lp.id },
        data: {
          title: 'সেরা ৫টি গ্যাজেট ধামাকা মেগা অফার | Pashora Shop',
          heroTitle: 'সেরা ৫টি ট্রেন্ডিং গ্যাজেট এখন বিশেষ ছাড়ে!',
          heroDescription: 'ফোল্ডেবল কেটলি, টু-ইন-ওয়ান ইয়ারবাডস, ৩০০ ঘণ্টা নেকব্যান্ড, সানফোর্ড লাইট ও B72-B ইয়ারবাডস — আপনার পছন্দের পণ্য সিলেক্ট করে সরাসরি ক্যাশ অন ডেলিভারিতে অর্ডার করুন!',
          ctaText: 'পণ্য বেছে অর্ডার করুন',
          isActive: true,
          showTestimonials: true,
          countdownEnd: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        }
      });
    }

    // Delete existing links for clean sort order
    await prisma.landingPageProduct.deleteMany({
      where: { landingPageId: lp.id }
    });

    // Create links
    for (let i = 0; i < products.length; i++) {
      await prisma.landingPageProduct.create({
        data: {
          landingPageId: lp.id,
          productId: products[i].id,
          sortOrder: i
        }
      });
    }
    console.log(`Linked ${products.length} products to ${slug}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());

import { getSiteUrl } from "@/lib/siteUrl";

export default function robots() {
    const siteUrl = getSiteUrl();
    return {
        rules: [
            {
                userAgent: "*",
                allow: [
                    "/",
                    "/_next/static/",
                    "/_next/image/",
                    "/logo.png",
                    "/favicon.ico"
                ],
                disallow: [
                    "/admin/",
                    "/api/",
                    "/checkout",
                    "/account/",
                    "/cart",
                    "/wishlist",
                    "/my-orders",
                    "/order/",
                    "/order-success/",
                    "/*?*sort=*",
                    "/*?*minPrice=*",
                    "/*?*maxPrice=*",
                ],
            },
            {
                userAgent: [
                    "Googlebot",
                    "Googlebot-Image",
                    "Googlebot-Mobile",
                    "Bingbot"
                ],
                allow: [
                    "/",
                    "/_next/static/",
                    "/_next/image/",
                    "/logo.png"
                ],
                disallow: [
                    "/admin/",
                    "/api/",
                    "/checkout",
                    "/account/",
                    "/cart",
                    "/wishlist",
                    "/my-orders",
                    "/order/",
                    "/order-success/",
                    "/*?*sort=*",
                ],
            },
            {
                userAgent: [
                    "GPTBot",
                    "PerplexityBot",
                    "ClaudeBot",
                    "Google-Extended",
                    "Applebot",
                    "TikTokBot"
                ],
                allow: [
                    "/",
                    "/product/",
                    "/lp/",
                    "/category/",
                    "/shop"
                ],
                disallow: [
                    "/admin/",
                    "/api/admin/",
                    "/checkout",
                    "/order/",
                ],
            }
        ],
        sitemap: `${siteUrl}/sitemap.xml`,
        host: siteUrl,
    };
}

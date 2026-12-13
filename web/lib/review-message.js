import {
    DEFAULT_HELPLINE,
    DEFAULT_STORE_NAME,
    formatCleanPhone,
} from "@/lib/tracking-message";
import { SITE_URL } from "@/lib/siteUrl";

export const REVIEW_HISTORY_NOTE_PREFIX = "কাস্টমারকে রিভিউ মেসেজ পাঠানো হয়েছে";

/**
 * Builds a polite Bengali review-request message for a delivered order.
 */
export function buildReviewRequestMessage(order, options = {}) {
    const customerName = order?.customerName || "সম্মানিত গ্রাহক";
    const orderNumber = order?.orderNumber || "";
    const siteName = options.siteName || DEFAULT_STORE_NAME;
    const helpline = options.helpline || DEFAULT_HELPLINE;
    const baseUrl = (options.siteUrl || SITE_URL).replace(/\/$/, "");

    const items = Array.isArray(order?.items) ? order.items : [];
    const productNames = items
        .map((item) => item?.name || item?.product?.name)
        .filter(Boolean);
    const firstSlug = items.find((item) => item?.product?.slug)?.product?.slug;
    const reviewUrl = firstSlug ? `${baseUrl}/product/${firstSlug}#reviews` : baseUrl;

    const productSummary =
        productNames.length === 1
            ? `🛍️ প্রোডাক্ট: ${productNames[0]}\n\n`
            : productNames.length > 1
              ? `🛍️ প্রোডাক্ট: ${productNames[0]} সহ আরও ${productNames.length - 1}টি পণ্য\n\n`
              : "";

    return (
        `আসসালামু আলাইকুম ${customerName}!\n` +
        `${siteName} থেকে আপনার অর্ডারটি${orderNumber ? ` (#${orderNumber})` : ""} ডেলিভারি সম্পন্ন হয়েছে। 🎉\n\n` +
        productSummary +
        `আমাদের প্রোডাক্টটি আপনার কাছে কেমন লেগেছে? আপনার মূল্যবান মতামত ও রিভিউ আমাদের জন্য খুবই গুরুত্বপূর্ণ। ⭐\n\n` +
        `ওয়েবসাইটে রিভিউ দিন অথবা সরাসরি এই মেসেজের রিপ্লাইয়ে আপনার অভিজ্ঞতা জানান:\n` +
        `👉 ${reviewUrl}\n\n` +
        `যেকোনো প্রয়োজনে যোগাযোগ করুন: ${helpline}\n\n` +
        `ধন্যবাদ!\n${siteName}`
    );
}

/**
 * Returns the direct WhatsApp wa.me link with encoded review request message.
 */
export function getReviewRequestWhatsAppUrl(order, options = {}) {
    const cleanPhone = formatCleanPhone(order?.phone);
    if (!cleanPhone) return null;
    const msg = buildReviewRequestMessage(order, options);
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
}

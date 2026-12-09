/**
 * Helper to construct customer tracking message and WhatsApp link for Steadfast shipments.
 */

export const DEFAULT_HELPLINE = "01620778044";
export const DEFAULT_STORE_NAME = "Pashora Shop";

/**
 * Standardize Bangladeshi phone numbers to international format (e.g. 8801XXXXXXXXX)
 */
export function formatCleanPhone(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (!digits) return null;
    if (digits.startsWith("01")) return `88${digits}`;
    if (digits.startsWith("8801")) return digits;
    return digits;
}

/**
 * Builds the professional Bengali SMS/WhatsApp notification text with the Steadfast live tracking link.
 */
export function buildTrackingMessage(order, options = {}) {
    const trackingCode = options.trackingNumber || order?.trackingNumber || "";
    const trackingUrl = trackingCode ? `https://steadfast.com.bd/t/${trackingCode}` : "";
    const customerName = order?.customerName || "সম্মানিত গ্রাহক";
    const orderNumber = order?.orderNumber || "";
    const totalAmount = order?.total ? `৳${Number(order.total).toLocaleString("en-BD")}` : "";
    const siteName = options.siteName || DEFAULT_STORE_NAME;
    const helpline = options.helpline || DEFAULT_HELPLINE;

    let msg = `আসসালামু আলাইকুম ${customerName}!\n` +
        `আপনার ${siteName}-এর অর্ডারটি (#${orderNumber}) কুরিয়ারে পাঠানো (Shipped) হয়েছে। 🎉\n\n` +
        `🚚 কুরিয়ার: Steadfast Courier\n`;

    if (trackingCode) {
        msg += `📦 ট্র্যাকিং কোড: ${trackingCode}\n` +
               `🔍 পার্সেল লাইভ ট্র্যাক করুন:\n${trackingUrl}\n\n`;
    }

    if (totalAmount) {
        msg += `💰 ক্যাশ অন ডেলিভারি প্রদেয় বিল: ${totalAmount}\n\n`;
    }

    msg += `কুরিয়ার ডেলিভারি ম্যান কল দিলে পণ্যটি চেক করে মূল্য পরিশোধ করে বুঝে নেবেন।\n` +
           `যেকোনো প্রয়োজনে আমাদের সাথে যোগাযোগ করুন: ${helpline}\n\n` +
           `ধন্যবাদ!\n${siteName}`;

    return msg;
}

/**
 * Returns the direct WhatsApp wa.me link with encoded tracking message.
 */
export function getTrackingWhatsAppUrl(order, options = {}) {
    const cleanPhone = formatCleanPhone(order?.phone);
    if (!cleanPhone) return null;
    const msg = buildTrackingMessage(order, options);
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
}

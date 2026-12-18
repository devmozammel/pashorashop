import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";

let cachedCreds = null;
let cachedAt = 0;
const CREDS_TTL_MS = 60 * 1000;

function sha256(value) {
    if (!value) return undefined;
    return createHash("sha256")
        .update(String(value).trim().toLowerCase())
        .digest("hex");
}

function formatBdPhone(phone) {
    if (!phone) return undefined;
    const clean = String(phone).replace(/\D/g, "");
    if (!clean) return undefined;
    if (clean.startsWith("0")) return "88" + clean;
    if (clean.startsWith("1") && clean.length === 10) return "880" + clean;
    return clean;
}

export async function getFacebookCapiCredentials() {
    const now = Date.now();
    if (cachedCreds && now - cachedAt < CREDS_TTL_MS) {
        return cachedCreds;
    }

    let pixelId = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID || "";
    let token = process.env.FACEBOOK_ACCESS_TOKEN || "";

    try {
        const setting = await prisma.siteSetting.findUnique({
            where: { key: "store_settings" },
        });
        if (setting?.value) {
            const parsed = JSON.parse(setting.value);
            if (parsed.facebookPixelId) pixelId = parsed.facebookPixelId;
            if (parsed.facebookConversionToken) token = parsed.facebookConversionToken;
        }
    } catch (err) {
        console.error("Failed to load Meta CAPI settings:", err);
    }

    cachedCreds = { pixelId, token };
    cachedAt = now;
    return cachedCreds;
}

export function extractRequestTrackingContext(req) {
    const forwardedFor = req.headers.get("x-forwarded-for");
    const ip = forwardedFor ? forwardedFor.split(",")[0].trim() : req.headers.get("x-real-ip") || undefined;
    const userAgent = req.headers.get("user-agent") || undefined;
    const fbp = req.cookies?.get?.("_fbp")?.value || undefined;
    const fbc = req.cookies?.get?.("_fbc")?.value || undefined;
    const eventSourceUrl = req.headers.get("referer") || undefined;
    return { ip, userAgent, fbp, fbc, eventSourceUrl };
}

export async function sendEvent(eventName, eventData = {}, userData = {}, eventId = null, eventSourceUrl = undefined) {
    const { pixelId, token } = await getFacebookCapiCredentials();
    if (!pixelId || !token) return { ok: false, skipped: true };

    const formattedPhone = formatBdPhone(userData.phone);
    const cleanedUserData = {
        em: userData.email ? [sha256(userData.email)] : undefined,
        ph: formattedPhone ? [sha256(formattedPhone)] : undefined,
        fn: userData.firstName ? [sha256(userData.firstName)] : undefined,
        ln: userData.lastName ? [sha256(userData.lastName)] : undefined,
        client_ip_address: userData.ip || undefined,
        client_user_agent: userData.userAgent || undefined,
        fbp: userData.fbp || undefined,
        fbc: userData.fbc || undefined,
    };

    Object.keys(cleanedUserData).forEach((k) => {
        if (cleanedUserData[k] === undefined) delete cleanedUserData[k];
    });

    const eventPayload = {
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        action_source: "website",
        user_data: cleanedUserData,
        custom_data: eventData,
    };

    if (eventId) eventPayload.event_id = String(eventId);
    if (eventSourceUrl) eventPayload.event_source_url = eventSourceUrl;

    try {
        const res = await fetch(
            `https://graph.facebook.com/v19.0/${pixelId}/events?access_token=${token}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ data: [eventPayload] }),
            }
        );
        return { ok: res.ok, status: res.status };
    } catch (error) {
        console.error("Facebook CAPI Error:", error);
        return { ok: false, error: error.message };
    }
}

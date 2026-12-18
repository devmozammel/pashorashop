import { NextResponse } from "next/server";
import { sendEvent, extractRequestTrackingContext } from "@/lib/facebook";

export const dynamic = "force-dynamic";

const ALLOWED_EVENTS = new Set([
    "PageView",
    "ViewContent",
    "AddToCart",
    "InitiateCheckout",
    "Search",
    "Lead",
]);

export async function POST(req) {
    try {
        const body = await req.json();
        const { eventName, eventId, eventSourceUrl, customData, userData } = body || {};

        if (!eventName || !ALLOWED_EVENTS.has(eventName)) {
            return NextResponse.json({ error: "Unsupported event" }, { status: 400 });
        }

        const ctx = extractRequestTrackingContext(req);
        const result = await sendEvent(
            eventName,
            customData || {},
            {
                ...(userData || {}),
                ip: ctx.ip,
                userAgent: ctx.userAgent,
                fbp: ctx.fbp,
                fbc: ctx.fbc,
            },
            eventId || null,
            eventSourceUrl || ctx.eventSourceUrl
        );

        return NextResponse.json({ ok: true, result });
    } catch (error) {
        console.error("Tracking API Error:", error);
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}

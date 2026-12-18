export const FB_PIXEL_ID = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID;

const SERVER_TRACKED_EVENTS = new Set([
    "ViewContent",
    "AddToCart",
    "InitiateCheckout",
    "Search",
    "Lead",
]);

function generateEventId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }
    return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export const pageview = () => {
    if (typeof window !== "undefined" && typeof window.fbq !== "undefined") {
        window.fbq("track", "PageView");
    }
};

// Fires both Browser Pixel and Server-Side CAPI with matching eventID for deduplication
export const event = (name, options = {}, eventID = null) => {
    const finalEventId = eventID || generateEventId();

    if (typeof window !== "undefined" && typeof window.fbq !== "undefined") {
        window.fbq("track", name, options, { eventID: finalEventId });
    }

    if (typeof window !== "undefined" && SERVER_TRACKED_EVENTS.has(name)) {
        try {
            fetch("/api/tracking/facebook", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                keepalive: true,
                body: JSON.stringify({
                    eventName: name,
                    eventId: finalEventId,
                    eventSourceUrl: window.location.href,
                    customData: options,
                }),
            }).catch(() => {});
        } catch (_) {}
    }
};

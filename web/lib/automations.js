
import { prisma } from "@/lib/prisma";
import { sendPriceDropEmail, sendRestockEmail, sendAbandonedCartEmail } from "@/lib/email";
import { formatCurrency } from "@/lib/utils/format";
import { sendChannelReply } from "@/lib/meta-api";
import { formatBangladeshiPhone } from "@/lib/steadfast";

export async function createNotification(userId, type, title, message, link) {
    try {
        await prisma.notification.create({
            data: {
                userId,
                type,
                title,
                message,
                link
            }
        });
    } catch (error) {
        console.error("Failed to create notification", error);
    }
}

export async function checkPriceDrop(productId, newPrice, oldPrice) {
    if (newPrice >= oldPrice) return;

    // Find all users who have this product in wishlist
    const wishlists = await prisma.wishlist.findMany({
        where: { productId },
        include: { user: true, product: true }
    });

    for (const entry of wishlists) {
        // Create in-app notification
        await createNotification(
            entry.userId,
            "PRICE_DROP",
            "Price Drop Alert!",
            `Great news! ${entry.product.name} is now cheaper. Buy it now for ${formatCurrency(newPrice)}!`,
            `/product/${entry.product.slug}`
        );

        // Send Real Email
        await sendPriceDropEmail({
            user: entry.user,
            product: entry.product,
            oldPrice,
            newPrice
        });
    }
}

export async function checkBackInStock(productId, newStock, oldStock) {
    if (oldStock > 0 || newStock <= 0) return;

    const wishlists = await prisma.wishlist.findMany({
        where: { productId },
        include: { user: true, product: true }
    });

    for (const entry of wishlists) {
        // Create in-app notification
        await createNotification(
            entry.userId,
            "RESTOCK",
            "Back in Stock!",
            `${entry.product.name} is back in stock. Grab it before it's gone!`,
            `/product/${entry.product.slug}`
        );

        // Send Real Email
        await sendRestockEmail({
            user: entry.user,
            product: entry.product
        });
    }
}

export async function checkAbandonedCheckouts() {
    // Find orders pending for more than 1 hour but less than 24 hours
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const abandonedOrders = await prisma.order.findMany({
        where: {
            status: "PENDING",
            createdAt: {
                lt: oneHourAgo,
                gt: twentyFourHoursAgo
            },
            userId: { not: null } // Only for logged in users we can notify
        },
        include: { user: true }
    });

    for (const order of abandonedOrders) {
        // Check if we already notified
        const existingNotif = await prisma.notification.findFirst({
            where: {
                userId: order.userId,
                type: "ABANDONED_CART",
                link: `/checkout/${order.id}`
            }
        });

        if (!existingNotif) {
            // Create in-app notification
            await createNotification(
                order.userId,
                "ABANDONED_CART",
                "Did you forget something?",
                "You have items waiting in your cart. Complete your purchase now!",
                `/checkout/${order.id}`
            );

            // Send Real Email
            await sendAbandonedCartEmail({
                user: order.user,
                orderUrl: `/checkout/${order.id}`
            });
        }
    }

    // 2. Also send automated WhatsApp recovery for AbandonedCheckout drafts (20m - 24h old)
    let waProcessed = 0;
    const twentyMinsAgo = new Date(Date.now() - 20 * 60 * 1000);
    const drafts = await prisma.abandonedCheckout.findMany({
        where: {
            recoveryNotifiedAt: null,
            callStatus: { notIn: ["FAKE", "CALLED"] },
            updatedAt: {
                lt: twentyMinsAgo,
                gt: twentyFourHoursAgo,
            },
        },
        take: 25,
    });

    for (const draft of drafts) {
        const cleanPhone = formatBangladeshiPhone(draft.phone);
        if (!cleanPhone || cleanPhone.length !== 11) continue;

        const waRecipient = `88${cleanPhone}`;
        const msg = `আসসালামু আলাইকুম ${draft.name || "স্যার/ম্যাম"}! আপনি Pashora Shop (pashorashop.com) থেকে আপনার পছন্দের পণ্যটি (মোট ৳${draft.total || 0}) অর্ডার করার চেষ্টা করছিলেন।\n\nঅর্ডারটি কনফার্ম করতে চাইলে আমাদের রিপ্লাই দিন অথবা কল করুন। ধন্যবাদ!`;

        const res = await sendChannelReply({
            channel: "WHATSAPP",
            externalUserId: waRecipient,
            externalThreadId: waRecipient,
            message: msg,
        }).catch(() => ({ ok: false }));

        if (res?.ok) {
            await prisma.abandonedCheckout.update({
                where: { id: draft.id },
                data: { recoveryNotifiedAt: new Date() },
            });
            waProcessed++;
        }
    }

    return abandonedOrders.length + waProcessed;
}

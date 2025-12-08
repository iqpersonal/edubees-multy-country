/**
 * Payment Status Callback Service
 * Real-time status updates for payment and payout events
 * Uses Firebase Realtime Database or Cloud Pub/Sub for notifications
 */

import { firebaseAdmin } from '../config/firebase';
import { logger } from '../logger';

const db = firebaseAdmin.firestore();

export interface PaymentStatusCallback {
    eventId: string;
    eventType: string;
    entityType: 'booking' | 'payout' | 'transfer';
    entityId: string;
    status: string;
    timestamp: string;
    data: any;
}

export interface CallbackSubscription {
    subscriptionId: string;
    userId: string;
    eventTypes: string[];
    webhookUrl: string;
    isActive: boolean;
    createdAt: string;
}

/**
 * Broadcast payment status callback
 */
export async function broadcastPaymentStatus(
    callback: PaymentStatusCallback
): Promise<void> {
    try {
        // 1. Store callback event in Firestore
        await db.collection('paymentCallbacks').add(callback);

        // 2. Publish to subscribed clients (Pub/Sub)
        await publishToSubscribers(callback);

        // 3. Send to registered webhooks
        await sendToWebhooks(callback);

        logger.info('Payment status broadcast completed', {
            eventId: callback.eventId,
            eventType: callback.eventType,
            entityId: callback.entityId
        });
    } catch (error: any) {
        logger.error('Failed to broadcast payment status', {
            error: error.message,
            callback
        });
        throw error;
    }
}

/**
 * Publish status to Pub/Sub topic
 */
export async function publishToSubscribers(
    callback: PaymentStatusCallback
): Promise<void> {
    try {
        // TODO: Integrate with Firebase Cloud Pub/Sub or Socket.io for real-time updates
        // For now, we store events in Firestore which clients can listen to

        // Use a safe document ID (don't use "/" as it's interpreted as path separator)
        const eventKey = `${callback.entityType}_${callback.entityId}`;
        
        // Store in a 'recent_events' collection for quick queries
        await db.collection('recentPaymentEvents').doc(eventKey).set(callback, { merge: true });

        logger.debug('Published to subscribers', {
            eventKey,
            eventType: callback.eventType
        });
    } catch (error: any) {
        logger.error('Failed to publish to subscribers', {
            error: error.message,
            eventId: callback.eventId
        });
    }
}

/**
 * Send callback to registered webhooks
 */
export async function sendToWebhooks(callback: PaymentStatusCallback): Promise<void> {
    try {
        // Find all subscriptions for this event type
        const subscriptions = await db.collection('webhookSubscriptions')
            .where('isActive', '==', true)
            .where('eventTypes', 'array-contains', callback.eventType)
            .get();

        logger.info('Found webhook subscriptions', {
            count: subscriptions.size,
            eventType: callback.eventType
        });

        // Send to each webhook
        for (const doc of subscriptions.docs) {
            const subscription = doc.data() as CallbackSubscription;
            
            // Send asynchronously (non-blocking)
            sendToWebhook(subscription.webhookUrl, callback).catch(error => {
                logger.error('Failed to send webhook', {
                    webhookUrl: subscription.webhookUrl,
                    error: error.message,
                    eventId: callback.eventId
                });
            });
        }
    } catch (error: any) {
        logger.error('Failed to send webhooks', {
            error: error.message,
            eventId: callback.eventId
        });
    }
}

/**
 * Send callback to a specific webhook URL
 */
async function sendToWebhook(
    webhookUrl: string,
    callback: PaymentStatusCallback,
    retries: number = 0
): Promise<void> {
    const MAX_RETRIES = 3;
    const RETRY_DELAY_MS = 2000;

    try {
        // Create AbortController for timeout (10 seconds)
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Talimi-Signature': generateWebhookSignature(callback),
                'X-Talimi-Event-ID': callback.eventId,
                'X-Talimi-Event-Type': callback.eventType
            },
            body: JSON.stringify(callback),
            signal: controller.signal
        });

        // Clear timeout on successful response
        clearTimeout(timeoutId);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        logger.info('Webhook sent successfully', {
            webhookUrl,
            eventId: callback.eventId,
            status: response.status
        });
    } catch (error: any) {
        if (retries < MAX_RETRIES) {
            logger.warn('Retrying webhook', {
                webhookUrl,
                eventId: callback.eventId,
                attempt: retries + 1,
                nextRetryIn: RETRY_DELAY_MS
            });

            // Wait and retry
            await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
            return sendToWebhook(webhookUrl, callback, retries + 1);
        }

        // Store failed webhook delivery
        await db.collection('failedWebhooks').add({
            webhookUrl,
            callback,
            error: error.message,
            retries,
            timestamp: new Date().toISOString()
        });

        throw error;
    }
}

/**
 * Generate webhook signature for verification
 */
function generateWebhookSignature(callback: PaymentStatusCallback): string {
    const crypto = require('crypto');
    const secret = process.env.WEBHOOK_SIGNING_SECRET || 'default-secret';
    const payload = JSON.stringify(callback);

    return crypto
        .createHmac('sha256', secret)
        .update(payload)
        .digest('hex');
}

/**
 * Subscribe to payment events via webhook
 */
export async function subscribeToWebhook(
    userId: string,
    webhookUrl: string,
    eventTypes: string[]
): Promise<CallbackSubscription> {
    try {
        // Validate webhook URL
        if (!isValidWebhookUrl(webhookUrl)) {
            throw new Error('Invalid webhook URL');
        }

        // Validate event types
        const validEventTypes = [
            'payment.completed',
            'payment.failed',
            'payout.requested',
            'payout.approved',
            'payout.rejected',
            'payout.completed',
            'transfer.initiated',
            'transfer.completed',
            'transfer.failed'
        ];

        const normalizedEventTypes = eventTypes.filter(type => 
            validEventTypes.includes(type) || type === '*'
        );

        if (normalizedEventTypes.length === 0) {
            throw new Error('No valid event types provided');
        }

        // Create subscription
        const subscriptionRef = db.collection('webhookSubscriptions').doc();
        const subscription: CallbackSubscription = {
            subscriptionId: subscriptionRef.id,
            userId,
            eventTypes: normalizedEventTypes,
            webhookUrl,
            isActive: true,
            createdAt: new Date().toISOString()
        };

        await subscriptionRef.set(subscription);

        logger.info('Webhook subscription created', {
            subscriptionId: subscription.subscriptionId,
            userId,
            webhookUrl,
            eventTypes: normalizedEventTypes
        });

        return subscription;
    } catch (error: any) {
        logger.error('Failed to create webhook subscription', {
            error: error.message,
            userId,
            webhookUrl
        });
        throw error;
    }
}

/**
 * Unsubscribe from webhook
 */
export async function unsubscribeWebhook(
    subscriptionId: string,
    userId: string
): Promise<void> {
    try {
        const docRef = db.collection('webhookSubscriptions').doc(subscriptionId);
        const doc = await docRef.get();

        if (!doc.exists) {
            throw new Error('Subscription not found');
        }

        const subscription = doc.data() as CallbackSubscription;
        
        // Verify ownership
        if (subscription.userId !== userId) {
            throw new Error('Unauthorized');
        }

        // Delete subscription
        await docRef.delete();

        logger.info('Webhook subscription deleted', {
            subscriptionId,
            userId
        });
    } catch (error: any) {
        logger.error('Failed to unsubscribe webhook', {
            error: error.message,
            subscriptionId,
            userId
        });
        throw error;
    }
}

/**
 * List webhook subscriptions for a user
 */
export async function listWebhookSubscriptions(userId: string): Promise<CallbackSubscription[]> {
    try {
        const snapshot = await db.collection('webhookSubscriptions')
            .where('userId', '==', userId)
            .get();

        return snapshot.docs.map(doc => ({
            subscriptionId: doc.id,
            ...doc.data()
        } as CallbackSubscription));
    } catch (error: any) {
        logger.error('Failed to list webhook subscriptions', {
            error: error.message,
            userId
        });
        throw error;
    }
}

/**
 * Update webhook subscription
 */
export async function updateWebhookSubscription(
    subscriptionId: string,
    userId: string,
    updates: Partial<CallbackSubscription>
): Promise<CallbackSubscription> {
    try {
        const docRef = db.collection('webhookSubscriptions').doc(subscriptionId);
        const doc = await docRef.get();

        if (!doc.exists) {
            throw new Error('Subscription not found');
        }

        const subscription = doc.data() as CallbackSubscription;
        
        // Verify ownership
        if (subscription.userId !== userId) {
            throw new Error('Unauthorized');
        }

        // Update allowed fields
        const allowedUpdates: Partial<CallbackSubscription> = {};
        if (updates.eventTypes) {
            allowedUpdates.eventTypes = updates.eventTypes;
        }
        if (updates.webhookUrl) {
            allowedUpdates.webhookUrl = updates.webhookUrl;
        }
        if (updates.isActive !== undefined) {
            allowedUpdates.isActive = updates.isActive;
        }

        await docRef.update(allowedUpdates);

        return {
            ...subscription,
            ...allowedUpdates
        };
    } catch (error: any) {
        logger.error('Failed to update webhook subscription', {
            error: error.message,
            subscriptionId,
            userId
        });
        throw error;
    }
}

/**
 * Validate webhook URL
 */
function isValidWebhookUrl(url: string): boolean {
    try {
        const urlObj = new URL(url);
        return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
        return false;
    }
}

/**
 * Get callback event history
 */
export async function getCallbackHistory(
    entityType: string,
    entityId: string,
    limit: number = 20
): Promise<PaymentStatusCallback[]> {
    try {
        const snapshot = await db.collection('paymentCallbacks')
            .where('entityType', '==', entityType)
            .where('entityId', '==', entityId)
            .orderBy('timestamp', 'desc')
            .limit(limit)
            .get();

        return snapshot.docs.map(doc => doc.data() as PaymentStatusCallback);
    } catch (error: any) {
        logger.error('Failed to get callback history', {
            error: error.message,
            entityType,
            entityId
        });
        throw error;
    }
}

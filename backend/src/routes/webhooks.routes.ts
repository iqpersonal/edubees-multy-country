/**
 * Webhook Routes for Payment System
 * Endpoints for receiving webhooks from payment gateways
 */

import { Router, Request, Response } from 'express';
import { logger } from '../logger';
import {
    handlePaymentCompleted,
    handlePayoutApproved,
    handlePayoutCompleted,
    handlePayoutRejected,
    logWebhookEvent
} from '../services/webhookHandlers';

const router = Router();

/**
 * Verify webhook signature (for security)
 */
function verifyWebhookSignature(req: Request, signature: string, secret: string): boolean {
    const crypto = require('crypto');
    const body = JSON.stringify(req.body);
    const hash = crypto
        .createHmac('sha256', secret)
        .update(body)
        .digest('hex');

    return hash === signature;
}

/**
 * POST /api/webhooks/payment-completed
 * Webhook: Payment gateway signals payment is complete
 */
router.post('/payment-completed', async (req: Request, res: Response): Promise<void> => {
    try {
        const signature = req.headers['x-webhook-signature'] as string;
        const secret = process.env.PAYMENT_WEBHOOK_SECRET;
        if (!secret) {
            logger.error('PAYMENT_WEBHOOK_SECRET not configured');
            res.status(500).json({ error: 'Webhook secret not configured' });
            return;
        }
        if (!secret) {
            logger.error('PAYMENT_WEBHOOK_SECRET not configured');
            res.status(500).json({ error: 'Webhook secret not configured' });
            return;
        }

        // Verify signature
        if (!verifyWebhookSignature(req, signature, secret)) {
            logger.warn('Invalid webhook signature', {
                path: '/payment-completed',
                ip: req.ip
            });
            res.status(401).json({ error: 'Invalid signature' });
            return;
        }

        const paymentData = req.body;

        // Log event
        await logWebhookEvent('payment_completed', paymentData);

        // Process payment
        await handlePaymentCompleted(paymentData);

        res.status(200).json({
            success: true,
            message: 'Payment webhook processed'
        });
    } catch (error: any) {
        logger.error('Error processing payment webhook', {
            error: error.message,
            path: '/payment-completed'
        });

        await logWebhookEvent('payment_completed', req.body, 'error', error.message);

        res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
});

/**
 * POST /api/webhooks/payout-approved
 * Webhook: Admin approves payout request
 */
router.post('/payout-approved', async (req: Request, res: Response): Promise<void> => {
    try {
        const signature = req.headers['x-webhook-signature'] as string;
        const secret = process.env.PAYOUT_WEBHOOK_SECRET || '';

        // Verify signature
        if (!verifyWebhookSignature(req, signature, secret)) {
            logger.warn('Invalid webhook signature', {
                path: '/payout-approved',
                ip: req.ip
            });
            res.status(401).json({ error: 'Invalid signature' });
            return;
        }

        const payoutData = req.body;

        // Log event
        await logWebhookEvent('payout_approved', payoutData);

        // Process payout approval
        await handlePayoutApproved(payoutData);

        res.status(200).json({
            success: true,
            message: 'Payout approval webhook processed'
        });
    } catch (error: any) {
        logger.error('Error processing payout approval webhook', {
            error: error.message,
            path: '/payout-approved'
        });

        await logWebhookEvent('payout_approved', req.body, 'error', error.message);

        res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
});

/**
 * POST /api/webhooks/payout-completed
 * Webhook: Bank transfer completed
 */
router.post('/payout-completed', async (req: Request, res: Response): Promise<void> => {
    try {
        const signature = req.headers['x-webhook-signature'] as string;
        const secret = process.env.PAYOUT_WEBHOOK_SECRET || '';

        // Verify signature
        if (!verifyWebhookSignature(req, signature, secret)) {
            logger.warn('Invalid webhook signature', {
                path: '/payout-completed',
                ip: req.ip
            });
            res.status(401).json({ error: 'Invalid signature' });
            return;
        }

        const payoutData = req.body;

        // Log event
        await logWebhookEvent('payout_completed', payoutData);

        // Process payout completion
        await handlePayoutCompleted(payoutData);

        res.status(200).json({
            success: true,
            message: 'Payout completion webhook processed'
        });
    } catch (error: any) {
        logger.error('Error processing payout completion webhook', {
            error: error.message,
            path: '/payout-completed'
        });

        await logWebhookEvent('payout_completed', req.body, 'error', error.message);

        res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
});

/**
 * POST /api/webhooks/payout-rejected
 * Webhook: Admin rejects payout request
 */
router.post('/payout-rejected', async (req: Request, res: Response): Promise<void> => {
    try {
        const signature = req.headers['x-webhook-signature'] as string;
        const secret = process.env.PAYOUT_WEBHOOK_SECRET || '';

        // Verify signature
        if (!verifyWebhookSignature(req, signature, secret)) {
            logger.warn('Invalid webhook signature', {
                path: '/payout-rejected',
                ip: req.ip
            });
            res.status(401).json({ error: 'Invalid signature' });
            return;
        }

        const payoutData = req.body;

        // Log event
        await logWebhookEvent('payout_rejected', payoutData);

        // Process payout rejection
        await handlePayoutRejected(payoutData);

        res.status(200).json({
            success: true,
            message: 'Payout rejection webhook processed'
        });
    } catch (error: any) {
        logger.error('Error processing payout rejection webhook', {
            error: error.message,
            path: '/payout-rejected'
        });

        await logWebhookEvent('payout_rejected', req.body, 'error', error.message);

        res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
});

/**
 * GET /api/webhooks/health
 * Health check for webhook endpoint
 */
router.get('/health', (req: Request, res: Response) => {
    res.status(200).json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

export default router;

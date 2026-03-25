import { Router } from 'express';
import { PaymentController } from '../controllers/payment.controller';
import { authMiddleware as verifyAuthToken, requireAdmin as verifyAdminRole } from '../middleware/auth';

const router = Router();
const paymentController = new PaymentController();

/**
 * WEBHOOK: Record payment from payment gateway
 */
router.post('/webhook/payment-success', async (req, res) => {
    const crypto = require('crypto');
    const signature = req.headers['x-webhook-signature'] as string;
    const secret = process.env.PAYMENT_WEBHOOK_SECRET;
    if (!secret) {
        return res.status(500).json({ error: 'Webhook secret not configured' });
    }
    if (signature) {
        const hash = crypto.createHmac('sha256', secret).update(JSON.stringify(req.body)).digest('hex');
        if (hash !== signature) {
            return res.status(401).json({ error: 'Invalid webhook signature' });
        }
    }
    await paymentController.recordPayment(req, res);
});

/**
 * TUTOR ROUTES
 */

// Get tutor's payment details
router.get('/tutor/payment-details', verifyAuthToken, async (req, res) => {
    await paymentController.getPaymentDetails(req, res);
});

// Add/Update bank details
router.put('/tutor/bank-details', verifyAuthToken, async (req, res) => {
    await paymentController.updateBankDetails(req, res);
});

// Request payout
router.post('/tutor/request-payout', verifyAuthToken, async (req, res) => {
    await paymentController.requestPayout(req, res);
});

// Get transaction history
router.get('/tutor/transactions', verifyAuthToken, async (req, res) => {
    await paymentController.getTransactionHistory(req, res);
});

// Get payout history
router.get('/tutor/payouts', verifyAuthToken, async (req, res) => {
    await paymentController.getPayoutHistory(req, res);
});

/**
 * ADMIN ROUTES
 */

// Get pending payouts
router.get('/admin/payouts/pending', verifyAuthToken, verifyAdminRole, async (req, res) => {
    await paymentController.getPendingPayouts(req, res);
});

// Approve payout
router.post('/admin/payouts/:payoutId/approve', verifyAuthToken, verifyAdminRole, async (req, res) => {
    await paymentController.approvePayout(req, res);
});

// Reject payout
router.post('/admin/payouts/:payoutId/reject', verifyAuthToken, verifyAdminRole, async (req, res) => {
    await paymentController.rejectPayout(req, res);
});

// Complete payout (after bank transfer)
router.post('/admin/payouts/:payoutId/complete', verifyAuthToken, verifyAdminRole, async (req, res) => {
    await paymentController.completePayout(req, res);
});

// Get commission analytics
router.get('/admin/analytics/commissions', verifyAuthToken, verifyAdminRole, async (req, res) => {
    await paymentController.getAnalytics(req, res);
});

export default router;

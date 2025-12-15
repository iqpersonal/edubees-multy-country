import { Request, Response } from 'express';
import { PaymentProcessingService } from '../services/paymentProcessing.service';
import { firebaseAdmin } from '../config/firebase';

interface AuthRequest extends Request {
  user?: { uid: string };
}

const db = firebaseAdmin.firestore();
const paymentService = new PaymentProcessingService();

export class PaymentController {
    /**
     * Webhook: Record payment when student completes payment
     * Called from payment gateway (Stripe, Moyasar, etc.)
     */
    async recordPayment(req: Request, res: Response): Promise<void> {
        try {
            const { bookingId, studentId, tutorId, amount, currency, paymentIntentId, paymentMethod } = req.body;

            // Validate required fields
            if (!bookingId || !studentId || !tutorId || !amount || !currency || !paymentIntentId) {
                res.status(400).json({ error: 'Missing required fields' });
                return;
            }

            // Record transaction
            const transactionId = await paymentService.recordPaymentTransaction(
                bookingId,
                studentId,
                tutorId,
                amount,
                currency,
                paymentIntentId,
                paymentMethod || 'credit_card'
            );

            // Update booking status
            await db.collection('bookings').doc(bookingId).update({
                status: 'confirmed',
                paymentTransactionId: transactionId,
                paidAt: new Date().toISOString()
            });

            res.status(200).json({
                success: true,
                transactionId,
                message: 'Payment recorded successfully'
            });
        } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            console.error('Error recording payment:', error);
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * Tutor: Request a payout
     * PUT /api/payments/request-payout
     */
    async requestPayout(req: Request, res: Response): Promise<void> {
        try {
            const tutorId = (req as AuthRequest).user?.uid;
            const { amount } = req.body;

            if (!tutorId) {
                res.status(401).json({ error: 'Unauthorized' });
                return;
            }

            if (!amount || amount <= 0) {
                res.status(400).json({ error: 'Invalid amount' });
                return;
            }

            const payoutId = await paymentService.createPayoutRequest(tutorId, amount, 'SAR');

            res.status(201).json({
                success: true,
                payoutId,
                message: 'Payout request submitted. An admin will review shortly.'
            });
        } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            console.error('Error requesting payout:', error);
            res.status(400).json({ error: error.message });
        }
    }

    /**
     * Admin: Get all pending payouts
     * GET /api/admin/payouts/pending
     */
    async getPendingPayouts(req: Request, res: Response): Promise<void> {
        try {
            const { limit = 50, offset = 0 } = req.query;

            const { payouts, total } = await paymentService.getPendingPayouts(
                parseInt(limit as string),
                parseInt(offset as string)
            );

            res.status(200).json({
                payouts,
                total,
                pagination: {
                    limit: parseInt(limit as string),
                    offset: parseInt(offset as string)
                }
            });
        } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            console.error('Error fetching pending payouts:', error);
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * Admin: Approve a payout
     * POST /api/admin/payouts/:payoutId/approve
     */
    async approvePayout(req: Request, res: Response): Promise<void> {
        try {
            const adminId = (req as AuthRequest).user?.uid;
            const { payoutId } = req.params;

            if (!adminId) {
                res.status(401).json({ error: 'Unauthorized' });
                return;
            }

            await paymentService.approvePayout(payoutId, adminId);

            res.status(200).json({
                success: true,
                message: 'Payout approved and queued for bank transfer'
            });
        } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            console.error('Error approving payout:', error);
            res.status(400).json({ error: error.message });
        }
    }

    /**
     * Admin: Reject a payout
     * POST /api/admin/payouts/:payoutId/reject
     */
    async rejectPayout(req: Request, res: Response): Promise<void> {
        try {
            const { payoutId } = req.params;
            const { reason } = req.body;

            if (!reason) {
                res.status(400).json({ error: 'Rejection reason required' });
                return;
            }

            await paymentService.rejectPayout(payoutId, reason);

            res.status(200).json({
                success: true,
                message: 'Payout rejected and balance restored'
            });
        } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            console.error('Error rejecting payout:', error);
            res.status(400).json({ error: error.message });
        }
    }

    /**
     * Tutor: Add/Update bank account details
     * PUT /api/tutor/bank-details
     */
    async updateBankDetails(req: Request, res: Response): Promise<void> {
        try {
            const tutorId = (req as AuthRequest).user?.uid;
            const { iban, accountHolder, bankName, country, currency } = req.body;

            if (!tutorId) {
                res.status(401).json({ error: 'Unauthorized' });
                return;
            }

            if (!iban || !accountHolder || !bankName || !country) {
                res.status(400).json({ error: 'Missing required fields' });
                return;
            }

            await paymentService.updateBankDetails(
                tutorId,
                iban,
                accountHolder,
                bankName,
                country,
                currency || 'SAR'
            );

            res.status(200).json({
                success: true,
                message: 'Bank details updated successfully'
            });
        } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            console.error('Error updating bank details:', error);
            res.status(400).json({ error: error.message });
        }
    }

    /**
     * Admin: Get commission analytics
     * GET /api/admin/analytics/commissions
     */
    async getAnalytics(req: Request, res: Response): Promise<void> {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                res.status(400).json({ error: 'startDate and endDate required' });
                return;
            }

            const analytics = await paymentService.getAnalytics(
                startDate as string,
                endDate as string
            );

            // Calculate totals
            let totalRevenue = 0;
            let totalCommission = 0;
            let totalPayouts = 0;
            let transactionCount = 0;

            analytics.forEach(record => {
                totalRevenue += record.totalRevenue || 0;
                totalCommission += record.totalCommission || 0;
                totalPayouts += record.totalPayouts || 0;
                transactionCount += record.transactionCount || 0;
            });

            res.status(200).json({
                period: { startDate, endDate },
                records: analytics,
                totals: {
                    totalRevenue,
                    totalCommission,
                    totalPayouts,
                    netProfit: totalCommission - totalPayouts,
                    transactionCount
                }
            });
        } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            console.error('Error fetching analytics:', error);
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * Admin: Complete a payout (after bank transfer)
     * POST /api/admin/payouts/:payoutId/complete
     */
    async completePayout(req: Request, res: Response): Promise<void> {
        try {
            const { payoutId } = req.params;
            const { trackingNumber } = req.body;

            if (!trackingNumber) {
                res.status(400).json({ error: 'Tracking number required' });
                return;
            }

            await paymentService.completePayout(payoutId, trackingNumber);

            res.status(200).json({
                success: true,
                message: 'Payout marked as completed',
                trackingNumber
            });
        } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            console.error('Error completing payout:', error);
            res.status(400).json({ error: error.message });
        }
    }

    /**
     * Tutor: Get payment details and earnings
     * GET /api/tutor/payment-details
     */
    async getPaymentDetails(req: Request, res: Response): Promise<void> {
        try {
            const tutorId = (req as AuthRequest).user?.uid;

            if (!tutorId) {
                res.status(401).json({ error: 'Unauthorized' });
                return;
            }

            const tutorDoc = await db.collection('users').doc(tutorId).get();

            if (!tutorDoc.exists) {
                res.status(404).json({ error: 'Tutor not found' });
                return;
            }

            const paymentDetails = tutorDoc.data()?.paymentDetails || {};

            res.status(200).json({
                success: true,
                paymentDetails
            });
        } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            console.error('Error fetching payment details:', error);
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * Tutor: Get transaction history
     * GET /api/tutor/transactions
     */
    async getTransactionHistory(req: Request, res: Response): Promise<void> {
        try {
            const tutorId = (req as AuthRequest).user?.uid;
            const { limit = 50, offset = 0 } = req.query;

            if (!tutorId) {
                res.status(401).json({ error: 'Unauthorized' });
                return;
            }

            const snapshot = await db.collection('paymentTransactions')
                .where('tutorId', '==', tutorId)
                .orderBy('createdAt', 'desc')
                .limit(parseInt(limit as string))
                .offset(parseInt(offset as string))
                .get();

            const transactions = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data()
            }));

            res.status(200).json({
                transactions,
                total: transactions.length
            });
        } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            console.error('Error fetching transaction history:', error);
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * Tutor: Get payout history
     * GET /api/tutor/payouts
     */
    async getPayoutHistory(req: Request, res: Response): Promise<void> {
        try {
            const tutorId = (req as AuthRequest).user?.uid;
            const { limit = 50, offset = 0, status } = req.query;

            if (!tutorId) {
                res.status(401).json({ error: 'Unauthorized' });
                return;
            }

            let query = db.collection('tutorPayouts').where('tutorId', '==', tutorId);

            if (status) {
                query = query.where('status', '==', status);
            }

            const snapshot = await query
                .orderBy('requestedAt', 'desc')
                .limit(parseInt(limit as string))
                .offset(parseInt(offset as string))
                .get();

            const payouts = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data()
            }));

            res.status(200).json({
                payouts,
                total: payouts.length
            });
        } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            console.error('Error fetching payout history:', error);
            res.status(500).json({ error: error.message });
        }
    }
}

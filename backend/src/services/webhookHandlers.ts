/**
 * Webhook Handlers for Payment System
 * Handles payment gateway webhooks (Stripe, Moyasar, etc.)
 */

import { logger } from '../logger';
import { firebaseAdmin } from '../config/firebase';
import { sendEmail, queueEmail } from './email/emailService';
import * as emailTemplates from './email/emailTemplates';

const db = firebaseAdmin.firestore();

/**
 * Process payment completed webhook
 */
export async function handlePaymentCompleted(
    paymentData: any
): Promise<void> {
    try {
        const {
            bookingId,
            studentId,
            tutorId,
            amount,
            currency,
            paymentIntentId,
            paymentMethod,
            studentEmail,
            tutorEmail,
            tutorName,
            studentName,
            classDate
        } = paymentData;

        // Validate required fields
        if (!bookingId || !studentId || !tutorId || !amount) {
            throw new Error('Missing required payment data');
        }

        // 1. Record payment transaction
        const transactionRef = db.collection('paymentTransactions').doc();
        await transactionRef.set({
            bookingId,
            studentId,
            tutorId,
            amount,
            currency,
            paymentIntentId,
            paymentMethod: paymentMethod || 'credit_card',
            status: 'completed',
            type: 'booking_payment',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });

        // 2. Update booking status
        await db.collection('bookings').doc(bookingId).update({
            status: 'confirmed',
            paymentTransactionId: transactionRef.id,
            paidAt: new Date().toISOString(),
            paymentMethod: paymentMethod || 'credit_card'
        });

        // 3. Update student balance (add to spent)
        await db.collection('users').doc(studentId).update({
            'studentMetrics.totalSpent': firebaseAdmin.firestore.FieldValue.increment(amount),
            'studentMetrics.lastPaymentDate': new Date().toISOString()
        });

        // 4. Calculate and distribute tutor earnings
        const commissionRate = 0.20; // 20% platform commission
        const taxRate = getTaxRate(currency); // Country-specific tax
        const commission = amount * commissionRate;
        const tax = commission * taxRate;
        const tutorEarning = amount - commission - tax;

        // 5. Update tutor earnings
        const tutorEarningsRef = db.collection('tutorEarnings').doc(tutorId);
        const tutorEarningsSnap = await tutorEarningsRef.get();

        if (tutorEarningsSnap.exists) {
            await tutorEarningsRef.update({
                totalEarnings: firebaseAdmin.firestore.FieldValue.increment(tutorEarning),
                totalCommissions: firebaseAdmin.firestore.FieldValue.increment(commission),
                totalTaxes: firebaseAdmin.firestore.FieldValue.increment(tax),
                pendingBalance: firebaseAdmin.firestore.FieldValue.increment(tutorEarning),
                bookingCount: firebaseAdmin.firestore.FieldValue.increment(1),
                updatedAt: new Date().toISOString()
            });
        } else {
            await tutorEarningsRef.set({
                tutorId,
                totalEarnings: tutorEarning,
                totalCommissions: commission,
                totalTaxes: tax,
                pendingBalance: tutorEarning,
                paidOut: 0,
                bookingCount: 1,
                currency,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });
        }

        // 6. Record commission entry
        await db.collection('commissions').add({
            bookingId,
            tutorId,
            studentId,
            grossAmount: amount,
            commission,
            tax,
            netAmount: tutorEarning,
            currency,
            paymentIntentId,
            createdAt: new Date().toISOString()
        });

        // 7. Send confirmation emails
        if (studentEmail) {
            const studentEmailTemplate = emailTemplates.paymentConfirmationEmail(
                studentName || 'Student',
                tutorName || 'Your Tutor',
                amount,
                currency,
                classDate || new Date().toISOString(),
                transactionRef.id
            );

            await queueEmail({
                to: studentEmail,
                template: studentEmailTemplate
            });
        }

        logger.info('Payment webhook processed successfully', {
            bookingId,
            transactionId: transactionRef.id,
            amount,
            currency
        });
    } catch (error: any) {
        logger.error('Error processing payment webhook', {
            error: error.message,
            paymentData
        });
        throw error;
    }
}

/**
 * Process payout approval webhook
 */
export async function handlePayoutApproved(
    payoutData: any
): Promise<void> {
    try {
        const {
            payoutId,
            tutorId,
            amount,
            currency,
            tutorEmail,
            tutorName,
            estimatedArrival
        } = payoutData;

        if (!payoutId || !tutorId || !amount) {
            throw new Error('Missing required payout data');
        }

        // 1. Update payout status
        await db.collection('tutorPayouts').doc(payoutId).update({
            status: 'processing',
            approvedAt: new Date().toISOString(),
            estimatedArrival: estimatedArrival || new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
            updatedAt: new Date().toISOString()
        });

        // 2. Update tutor balance (deduct from pending)
        await db.collection('tutorEarnings').doc(tutorId).update({
            pendingBalance: firebaseAdmin.firestore.FieldValue.increment(-amount),
            updatedAt: new Date().toISOString()
        });

        // 3. Send approval email
        if (tutorEmail) {
            const emailTemplate = emailTemplates.payoutApprovedEmail(
                tutorName || 'Tutor',
                amount,
                currency,
                payoutId,
                estimatedArrival || new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
            );

            await queueEmail({
                to: tutorEmail,
                template: emailTemplate
            });
        }

        logger.info('Payout approval webhook processed', {
            payoutId,
            tutorId,
            amount
        });
    } catch (error: any) {
        logger.error('Error processing payout approval webhook', {
            error: error.message,
            payoutData
        });
        throw error;
    }
}

/**
 * Process payout completed webhook (bank transfer completed)
 */
export async function handlePayoutCompleted(
    payoutData: any
): Promise<void> {
    try {
        const {
            payoutId,
            tutorId,
            amount,
            currency,
            trackingNumber,
            tutorEmail,
            tutorName
        } = payoutData;

        if (!payoutId || !tutorId) {
            throw new Error('Missing required payout data');
        }

        // 1. Update payout status
        await db.collection('tutorPayouts').doc(payoutId).update({
            status: 'completed',
            completedAt: new Date().toISOString(),
            trackingNumber,
            updatedAt: new Date().toISOString()
        });

        // 2. Update tutor earnings (add to paid out)
        await db.collection('tutorEarnings').doc(tutorId).update({
            paidOut: firebaseAdmin.firestore.FieldValue.increment(amount),
            updatedAt: new Date().toISOString()
        });

        // 3. Send completion email
        if (tutorEmail) {
            const emailTemplate = emailTemplates.payoutCompletedEmail(
                tutorName || 'Tutor',
                amount,
                currency,
                payoutId,
                trackingNumber || 'N/A'
            );

            await queueEmail({
                to: tutorEmail,
                template: emailTemplate
            });
        }

        logger.info('Payout completion webhook processed', {
            payoutId,
            tutorId,
            trackingNumber
        });
    } catch (error: any) {
        logger.error('Error processing payout completion webhook', {
            error: error.message,
            payoutData
        });
        throw error;
    }
}

/**
 * Process payout rejection webhook
 */
export async function handlePayoutRejected(
    payoutData: any
): Promise<void> {
    try {
        const {
            payoutId,
            tutorId,
            amount,
            currency,
            reason,
            tutorEmail,
            tutorName
        } = payoutData;

        if (!payoutId || !tutorId) {
            throw new Error('Missing required payout data');
        }

        // 1. Update payout status
        await db.collection('tutorPayouts').doc(payoutId).update({
            status: 'rejected',
            rejectionReason: reason || 'Admin rejection',
            rejectedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });

        // 2. Restore tutor balance (add back to pending)
        await db.collection('tutorEarnings').doc(tutorId).update({
            pendingBalance: firebaseAdmin.firestore.FieldValue.increment(amount),
            updatedAt: new Date().toISOString()
        });

        // 3. Send rejection email
        if (tutorEmail) {
            const emailTemplate = emailTemplates.payoutRejectedEmail(
                tutorName || 'Tutor',
                amount,
                currency,
                payoutId,
                reason || 'Your payout request could not be processed. Please check your bank details and try again.'
            );

            await queueEmail({
                to: tutorEmail,
                template: emailTemplate
            });
        }

        logger.info('Payout rejection webhook processed', {
            payoutId,
            tutorId,
            reason
        });
    } catch (error: any) {
        logger.error('Error processing payout rejection webhook', {
            error: error.message,
            payoutData
        });
        throw error;
    }
}

/**
 * Get tax rate based on currency/country
 */
function getTaxRate(currency: string): number {
    // Tax rates by currency (GCC countries: 5% VAT, others: no tax)
    const taxRates: { [key: string]: number } = {
        'SAR': 0.05, // Saudi Arabia
        'AED': 0.05, // United Arab Emirates
        'KWD': 0.00, // Kuwait
        'QAR': 0.00, // Qatar
        'BHD': 0.00, // Bahrain
        'OMR': 0.00   // Oman
    };

    return taxRates[currency] || 0;
}

/**
 * Log webhook event for audit purposes
 */
export async function logWebhookEvent(
    eventType: string,
    eventData: any,
    status: string = 'success',
    error?: string
): Promise<void> {
    try {
        await db.collection('webhookLogs').add({
            eventType,
            status,
            eventData,
            error: error || null,
            timestamp: new Date().toISOString(),
            receivedAt: new Date().toISOString()
        });
    } catch (error) {
        logger.error('Failed to log webhook event', {
            eventType,
            error: (error as any).message
        });
    }
}

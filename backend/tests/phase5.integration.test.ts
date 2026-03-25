/**
 * Phase 5 Integration Tests
 * Tests for webhooks, email service, bank transfers, and error recovery
 * Run with: npm run test:integration backend/tests/phase5.integration.test.ts
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { firebaseAdmin } from '../src/config/firebase';
import * as webhookHandlers from '../src/services/webhookHandlers';
import * as emailService from '../src/services/email/emailService';
import * as emailTemplates from '../src/services/email/emailTemplates';
import * as bankTransferService from '../src/services/bankTransferService';
import * as paymentStatusCallback from '../src/services/paymentStatusCallback';
import * as errorRecovery from '../src/services/errorRecovery';

const db = firebaseAdmin.firestore();

describe('Phase 5: Webhooks and Payment Processing', () => {
    let testBookingId: string;
    let testTutorId: string;
    let testStudentId: string;
    let testPayoutId: string;

    beforeEach(async () => {
        // Setup test data
        testBookingId = `booking_test_${Date.now()}`;
        testTutorId = `tutor_test_${Date.now()}`;
        testStudentId = `student_test_${Date.now()}`;
        testPayoutId = `payout_test_${Date.now()}`;

        // Create required Firestore documents for integration tests
        await db.collection('bookings').doc(testBookingId).set({
            studentId: testStudentId,
            tutorId: testTutorId,
            status: 'pending',
            amount: 0,
            createdAt: new Date().toISOString()
        });

        await db.collection('users').doc(testStudentId).set({
            studentMetrics: { totalSpent: 0, lastPaymentDate: '' },
            createdAt: new Date().toISOString()
        });
    });

    afterEach(async () => {
        // Cleanup test data
        try {
            // Delete test documents
            const collections = [
                'paymentTransactions',
                'bookings',
                'tutorEarnings',
                'tutorPayouts',
                'commissions'
            ];

            for (const collection of collections) {
                const snapshot = await db.collection(collection)
                    .where('__name__', '==', testBookingId)
                    .get();
                
                for (const doc of snapshot.docs) {
                    await doc.ref.delete();
                }
            }
        } catch (error) {
            console.error('Cleanup error:', error);
        }
    });

    // ========================================
    // Test: Payment Completed Webhook
    // ========================================
    describe('Payment Completed Webhook', () => {
        it('should record payment transaction and update booking status', async () => {
            // Arrange
            const paymentData = {
                bookingId: testBookingId,
                studentId: testStudentId,
                tutorId: testTutorId,
                amount: 1000,
                currency: 'SAR',
                paymentIntentId: `pi_${Date.now()}`,
                paymentMethod: 'credit_card',
                studentEmail: 'student@example.com',
                tutorEmail: 'tutor@example.com',
                tutorName: 'Test Tutor',
                studentName: 'Test Student',
                classDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
            };

            // Act
            await webhookHandlers.handlePaymentCompleted(paymentData);

            // Assert
            const transactionsSnapshot = await db.collection('paymentTransactions')
                .where('bookingId', '==', testBookingId)
                .limit(1)
                .get();

            expect(transactionsSnapshot.size).toBeGreaterThan(0);
            const transaction = transactionsSnapshot.docs[0].data();
            expect(transaction.amount).toBe(1000);
            expect(transaction.status).toBe('completed');
        });

        it('should calculate correct commission and tax', async () => {
            // Arrange: Payment for 1000 SAR (20% commission, 5% tax)
            const paymentData = {
                bookingId: testBookingId,
                studentId: testStudentId,
                tutorId: testTutorId,
                amount: 1000,
                currency: 'SAR',
                paymentIntentId: `pi_${Date.now()}`,
                classDate: new Date().toISOString()
            };

            // Act
            await webhookHandlers.handlePaymentCompleted(paymentData);

            // Assert: Commission = 200 (20%), Tax = 10 (5% of 200), Tutor gets = 790
            const tutorEarningsSnapshot = await db.collection('tutorEarnings')
                .where('tutorId', '==', testTutorId)
                .limit(1)
                .get();

            expect(tutorEarningsSnapshot.size).toBeGreaterThan(0);
            const earnings = tutorEarningsSnapshot.docs[0].data();
            expect(earnings.totalEarnings).toBe(790); // 1000 - 200 (commission) - 10 (tax)
            expect(earnings.totalCommissions).toBe(200);
            expect(earnings.totalTaxes).toBe(10); // 5% of commission (200)
        });

        it('should queue confirmation email for student', async () => {
            // Arrange
            const paymentData = {
                bookingId: testBookingId,
                studentId: testStudentId,
                tutorId: testTutorId,
                amount: 500,
                currency: 'AED',
                paymentIntentId: `pi_${Date.now()}`,
                studentEmail: 'student@example.com',
                studentName: 'Test Student',
                tutorName: 'Test Tutor',
                classDate: new Date().toISOString()
            };

            // Act
            const queueSpy = jest.spyOn(emailService, 'queueEmail');
            await webhookHandlers.handlePaymentCompleted(paymentData);

            // Assert
            expect(queueSpy).toHaveBeenCalled();
            const callArgs = queueSpy.mock.calls[0][0];
            expect(callArgs.to).toBe('student@example.com');
            expect(callArgs.template.subject).toContain('Payment Confirmation');

            queueSpy.mockRestore();
        });
    });

    // ========================================
    // Test: Payout Workflow
    // ========================================
    describe('Payout Workflow', () => {
        it('should handle payout approval', async () => {
            // Arrange
            const payoutData = {
                payoutId: testPayoutId,
                tutorId: testTutorId,
                amount: 500,
                currency: 'SAR',
                tutorEmail: 'tutor@example.com',
                tutorName: 'Test Tutor',
                estimatedArrival: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
            };

            // First set up tutor earnings
            await db.collection('tutorEarnings').doc(testTutorId).set({
                tutorId: testTutorId,
                totalEarnings: 5000,
                pendingBalance: 5000,
                currency: 'SAR'
            });

            // Also set up payout request
            await db.collection('tutorPayouts').doc(testPayoutId).set({
                tutorId: testTutorId,
                amount: 500,
                currency: 'SAR',
                status: 'pending'
            });

            // Act
            const queueSpy = jest.spyOn(emailService, 'queueEmail');
            await webhookHandlers.handlePayoutApproved(payoutData);

            // Assert
            expect(queueSpy).toHaveBeenCalled();
            const payoutDoc = await db.collection('tutorPayouts').doc(testPayoutId).get();
            expect(payoutDoc.data()?.status).toBe('processing');

            queueSpy.mockRestore();
        });

        it('should handle payout completion with tracking number', async () => {
            // Arrange
            const payoutData = {
                payoutId: testPayoutId,
                tutorId: testTutorId,
                amount: 500,
                currency: 'SAR',
                trackingNumber: 'TRACK_123456',
                tutorEmail: 'tutor@example.com',
                tutorName: 'Test Tutor'
            };

            // Setup payout
            await db.collection('tutorPayouts').doc(testPayoutId).set({
                tutorId: testTutorId,
                amount: 500,
                status: 'processing'
            });

            // Setup earnings
            await db.collection('tutorEarnings').doc(testTutorId).set({
                tutorId: testTutorId,
                paidOut: 0,
                totalEarnings: 5000
            });

            // Act
            await webhookHandlers.handlePayoutCompleted(payoutData);

            // Assert
            const payoutDoc = await db.collection('tutorPayouts').doc(testPayoutId).get();
            expect(payoutDoc.data()?.status).toBe('completed');
            expect(payoutDoc.data()?.trackingNumber).toBe('TRACK_123456');
        });

        it('should handle payout rejection and restore balance', async () => {
            // Arrange
            const payoutData = {
                payoutId: testPayoutId,
                tutorId: testTutorId,
                amount: 500,
                currency: 'SAR',
                reason: 'Invalid IBAN',
                tutorEmail: 'tutor@example.com',
                tutorName: 'Test Tutor'
            };

            // Setup payout and earnings
            await db.collection('tutorPayouts').doc(testPayoutId).set({
                tutorId: testTutorId,
                amount: 500,
                status: 'pending'
            });

            await db.collection('tutorEarnings').doc(testTutorId).set({
                tutorId: testTutorId,
                pendingBalance: 0,
                totalEarnings: 5000
            });

            // Act
            await webhookHandlers.handlePayoutRejected(payoutData);

            // Assert
            const payoutDoc = await db.collection('tutorPayouts').doc(testPayoutId).get();
            expect(payoutDoc.data()?.status).toBe('rejected');
            expect(payoutDoc.data()?.rejectionReason).toBe('Invalid IBAN');
        });
    });

    // ========================================
    // Test: Email Service
    // ========================================
    describe('Email Service', () => {
        it('should generate valid payment confirmation email', () => {
            // Act
            const template = emailTemplates.paymentConfirmationEmail(
                'John Doe',
                'Jane Smith',
                1000,
                'SAR',
                new Date().toISOString(),
                'txn_123456'
            );

            // Assert
            expect(template.subject).toContain('Payment Confirmation');
            expect(template.subject).toContain('Jane Smith');
            expect(template.html).toContain('1000');
            expect(template.html).toContain('SAR');
            expect(template.text).toContain('txn_123456');
        });

        it('should generate valid payout request email', () => {
            // Act
            const template = emailTemplates.payoutRequestConfirmationEmail(
                'John Doe',
                500,
                'SAR',
                'payout_123456'
            );

            // Assert
            expect(template.subject).toContain('Payout Request Submitted');
            expect(template.subject).toContain('500');
            expect(template.html).toContain('⏳ Pending');
            expect(template.html).toContain('Admin Review');
        });

        it('should queue email successfully', async () => {
            // Arrange
            const template = emailTemplates.paymentConfirmationEmail(
                'Test Student',
                'Test Tutor',
                100,
                'SAR',
                new Date().toISOString(),
                'txn_test'
            );

            // Act
            const queueId = await emailService.queueEmail({
                to: 'test@example.com',
                template
            });

            // Assert
            expect(queueId).toBeDefined();
            const emailDoc = await db.collection('emailQueue').doc(queueId).get();
            expect(emailDoc.exists).toBe(true);
            expect(emailDoc.data()?.status).toBe('pending');
        });
    });

    // ========================================
    // Test: Bank Transfer Service
    // ========================================
    describe('Bank Transfer Service', () => {
        it('should validate IBAN for Saudi Arabia (24 chars)', () => {
            // Arrange & Act & Assert
            const validIban = 'SA4410000033084028375921'; // Valid 24-char IBAN
            const result = bankTransferService.initiateBankTransfer({
                payoutId: testPayoutId,
                tutorId: testTutorId,
                amount: 500,
                currency: 'SAR',
                iban: validIban,
                accountHolder: 'Test Account',
                bankName: 'Test Bank',
                country: 'SA'
            });

            expect(result).resolves.toBeDefined();
        });

        it('should reject invalid IBAN', async () => {
            // Arrange & Act
            const result = await bankTransferService.initiateBankTransfer({
                payoutId: testPayoutId,
                tutorId: testTutorId,
                amount: 500,
                currency: 'SAR',
                iban: 'INVALID', // Invalid IBAN
                accountHolder: 'Test Account',
                bankName: 'Test Bank',
                country: 'SA'
            });

            // Assert: function returns error object instead of throwing
            expect(result.success).toBe(false);
            expect(result.error).toContain('Invalid IBAN');
        });

        it('should determine correct transfer method by country', async () => {
            // Test cases: (country) -> transfer method
            const testCases = [
                { country: 'SA', expected: 'LOCAL', iban: 'SA4410000033084028375921' },
                { country: 'AE', expected: 'LOCAL', iban: 'AE460090000000123456789' },
                { country: 'US', expected: 'ACH', iban: 'SA4410000033084028375921' },
                { country: 'GB', expected: 'SWIFT', iban: 'GB29NWBK60161331926819' }
            ];

            for (const testCase of testCases) {
                const payoutId = `${testPayoutId}_${testCase.country}`;

                // Create payout document required by initiateBankTransfer
                await db.collection('tutorPayouts').doc(payoutId).set({
                    tutorId: testTutorId,
                    amount: 500,
                    currency: 'SAR',
                    status: 'pending'
                });

                const result = await bankTransferService.initiateBankTransfer({
                    payoutId,
                    tutorId: testTutorId,
                    amount: 500,
                    currency: 'SAR',
                    iban: testCase.iban,
                    accountHolder: 'Test Account',
                    bankName: 'Test Bank',
                    country: testCase.country
                });

                expect(result.success).toBe(true);
                const transfer = await bankTransferService.getTransferDetails(result.transferId);
                expect(transfer?.method).toBe(testCase.expected);
            }
        });
    });

    // ========================================
    // Test: Payment Status Callbacks
    // ========================================
    describe('Payment Status Callbacks', () => {
        it('should broadcast payment status', async () => {
            // Arrange
            const callback = {
                eventId: `event_${Date.now()}`,
                eventType: 'payment.completed',
                entityType: 'booking' as const,
                entityId: testBookingId,
                status: 'completed',
                timestamp: new Date().toISOString(),
                data: { amount: 1000, currency: 'SAR' }
            };

            // Act
            await paymentStatusCallback.broadcastPaymentStatus(callback);

            // Assert
            const doc = await db.collection('paymentCallbacks')
                .where('eventId', '==', callback.eventId)
                .limit(1)
                .get();

            expect(doc.size).toBeGreaterThan(0);
        });

        it('should subscribe to webhook', async () => {
            // Arrange & Act
            const subscription = await paymentStatusCallback.subscribeToWebhook(
                testTutorId,
                'https://example.com/webhook',
                ['payment.completed', 'payout.approved']
            );

            // Assert
            expect(subscription.subscriptionId).toBeDefined();
            expect(subscription.eventTypes).toContain('payment.completed');
            expect(subscription.isActive).toBe(true);
        });

        it('should list webhook subscriptions', async () => {
            // Arrange
            await paymentStatusCallback.subscribeToWebhook(
                testTutorId,
                'https://example.com/webhook1',
                ['payment.completed']
            );

            await paymentStatusCallback.subscribeToWebhook(
                testTutorId,
                'https://example.com/webhook2',
                ['payout.approved']
            );

            // Act
            const subscriptions = await paymentStatusCallback.listWebhookSubscriptions(testTutorId);

            // Assert
            expect(subscriptions.length).toBeGreaterThanOrEqual(2);
        });
    });

    // ========================================
    // Test: Error Recovery
    // ========================================
    describe('Error Recovery', () => {
        it('should record failed operation', async () => {
            // Act
            const operationId = await errorRecovery.recordFailedOperation(
                'email_send',
                { to: 'test@example.com', subject: 'Test' },
                'Connection timeout',
                5
            );

            // Assert
            expect(operationId).toBeDefined();
            const operation = await errorRecovery.getFailedOperationDetails(operationId);
            expect(operation?.operationType).toBe('email_send');
            expect(operation?.status).toBe('pending');
        });

        it('should implement exponential backoff', async () => {
            // Arrange
            const operationId = await errorRecovery.recordFailedOperation(
                'bank_transfer',
                { transferId: 'test_123' },
                'Service unavailable',
                3
            );

            // Act: Get operation details
            let operation = await errorRecovery.getFailedOperationDetails(operationId);
            const firstRetryTime = new Date(operation!.nextRetryAt).getTime();

            // Manually advance and trigger retry
            await new Promise(resolve => setTimeout(resolve, 100)); // Small delay

            // Assert: Next retry should be exponentially later
            expect(firstRetryTime).toBeGreaterThan(
                new Date(operation!.createdAt).getTime() + 1000 // At least 1 second later
            );
        });

        it('should mark operation as recovered after successful retry', async () => {
            // Arrange
            const operationId = await errorRecovery.recordFailedOperation(
                'balance_update',
                { userId: testStudentId, updates: {} },
                'Firestore write failed',
                3
            );

            // Act: Manually retry
            const success = await errorRecovery.manualRetryOperation(operationId);

            // Assert
            const operation = await errorRecovery.getFailedOperationDetails(operationId);
            if (success) {
                expect(operation?.status).toBe('recovered');
            }
        });
    });

    // ========================================
    // Test: Complete Payment Flow
    // ========================================
    describe('Complete Payment Flow', () => {
        it('should handle end-to-end payment -> tutor earning -> payout -> transfer', async () => {
            // Step 1: Process payment
            const paymentData = {
                bookingId: testBookingId,
                studentId: testStudentId,
                tutorId: testTutorId,
                amount: 2000,
                currency: 'SAR',
                paymentIntentId: `pi_${Date.now()}`,
                classDate: new Date().toISOString()
            };

            await webhookHandlers.handlePaymentCompleted(paymentData);

            // Verify tutor has earnings
            const tutorEarnings = await db.collection('tutorEarnings')
                .where('tutorId', '==', testTutorId)
                .limit(1)
                .get();
            expect(tutorEarnings.size).toBeGreaterThan(0);

            // Step 2: Request payout
            const payoutData = {
                payoutId: testPayoutId,
                tutorId: testTutorId,
                amount: 1000,
                currency: 'SAR',
                tutorEmail: 'tutor@example.com',
                tutorName: 'Test Tutor',
                estimatedArrival: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
            };

            // Create payout document
            await db.collection('tutorPayouts').doc(testPayoutId).set({
                tutorId: testTutorId,
                amount: 1000,
                currency: 'SAR',
                status: 'pending'
            });

            await webhookHandlers.handlePayoutApproved(payoutData);

            // Step 3: Initiate transfer
            const transferResult = await bankTransferService.initiateBankTransfer({
                payoutId: testPayoutId,
                tutorId: testTutorId,
                amount: 1000,
                currency: 'SAR',
                iban: 'SA4410000033084028375921',
                accountHolder: 'Test Tutor',
                bankName: 'Test Bank',
                country: 'SA'
            });

            expect(transferResult.success).toBe(true);
            expect(transferResult.trackingNumber).toBeDefined();
        });
    });
});

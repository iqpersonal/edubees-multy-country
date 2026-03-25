import { firebaseAdmin } from '../config/firebase';
import { PaymentTransaction, TutorPayout } from '../models/user';

const db = firebaseAdmin.firestore();

export class PaymentProcessingService {
    /**
     * Configuration for commission rates
     */
    private readonly COMMISSION_CONFIG = {
        platformCommission: 20,  // 20%
        minimumPayoutAmount: {
            'SAR': 100,
            'AED': 100,
            'USD': 20
        },
        bankTransferFees: {
            'local': 0,
            'domestic': 5,
            'international': 25
        },
        taxRates: {
            'SA': 0,
            'AE': 5,
            'KW': 0
        }
    };

    /**
     * Record a payment transaction when student pays for a booking
     * Calculates commission and updates tutor's pending balance
     */
    async recordPaymentTransaction(
        bookingId: string,
        studentId: string,
        tutorId: string,
        amount: number,
        currency: string,
        paymentIntentId: string,
        paymentMethod: 'credit_card' | 'mada' | 'stc_pay' = 'credit_card'
    ): Promise<string> {
        try {
            // 1. Calculate commission amounts
            const platformPercentage = this.COMMISSION_CONFIG.platformCommission;
            const tutorPercentage = 100 - platformPercentage;

            const platformAmount = Math.round((amount * platformPercentage) / 100);
            const tutorAmountBeforeTax = amount - platformAmount;

            // 2. Apply tax if applicable
            const taxRate = this.COMMISSION_CONFIG.taxRates[currency as keyof typeof this.COMMISSION_CONFIG.taxRates] || 0;
            const taxAmount = taxRate > 0 ? Math.round((tutorAmountBeforeTax * taxRate) / 100) : 0;
            const netTutorAmount = tutorAmountBeforeTax - taxAmount;

            // 3. Create payment transaction record
            const transaction: PaymentTransaction = {
                id: '',
                bookingId,
                studentId,
                tutorId,
                amount,
                currency,
                paymentGateway: 'stripe',  // Can be parameterized
                paymentIntentId,
                paymentMethod,
                status: 'paid',
                paidAt: new Date().toISOString(),
                commission: {
                    platformPercentage,
                    platformAmount,
                    tutorPercentage,
                    tutorAmount: tutorAmountBeforeTax,
                    taxPercentage: taxRate,
                    taxAmount: taxAmount || undefined,
                    netTutorAmount
                },
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            // 4. Save transaction to Firestore
            const docRef = await db.collection('paymentTransactions').add(transaction);
            const transactionId = docRef.id;

            // 5. Update tutor's pending balance in a transaction
            await this._updateTutorBalance(tutorId, netTutorAmount, amount);

            // 6. Record analytics
            await this._recordAnalytics(currency, amount, platformAmount);

            console.log(`✅ Payment recorded: ${transactionId} (${netTutorAmount} ${currency} to tutor)`);
            return transactionId;
        } catch (error) {
            console.error('❌ Error recording payment:', error);
            throw new Error(`Failed to record payment: ${(error instanceof Error ? (error instanceof Error ? (error instanceof Error ? error.message : String(error)) : String(error)) : String(error))}`);
        }
    }

    /**
     * Handle refund when booking is cancelled
     */
    async handleRefund(
        transactionId: string,
        bookingId: string,
        reason: string
    ): Promise<void> {
        try {
            const transactionRef = db.collection('paymentTransactions').doc(transactionId);
            const transactionDoc = await transactionRef.get();

            if (!transactionDoc.exists) {
                throw new Error('Transaction not found');
            }

            const transaction = transactionDoc.data() as PaymentTransaction;

            if (transaction.status === 'refunded') {
                throw new Error('Transaction already refunded');
            }

            const tutorId = transaction.tutorId;
            const netTutorAmount = transaction.commission.netTutorAmount;

            // Update transaction status
            await transactionRef.update({
                status: 'refunded',
                updatedAt: new Date().toISOString()
            });

            // Deduct from tutor's pending balance
            await this._deductTutorBalance(tutorId, netTutorAmount);

            console.log(`✅ Refund processed: ${transactionId} (${netTutorAmount} refunded from tutor)`);
        } catch (error) {
            console.error('❌ Error processing refund:', error);
            throw new Error(`Failed to process refund: ${(error instanceof Error ? (error instanceof Error ? (error instanceof Error ? error.message : String(error)) : String(error)) : String(error))}`);
        }
    }

    /**
     * Create a payout request for a tutor
     */
    async createPayoutRequest(
        tutorId: string,
        amount: number,
        currency: string,
        requestedBy: string = 'tutor'
    ): Promise<string> {
        try {
            // 1. Validate minimum amount
            const minAmount = this.COMMISSION_CONFIG.minimumPayoutAmount[currency as keyof typeof this.COMMISSION_CONFIG.minimumPayoutAmount];
            if (!minAmount) {
                throw new Error(`Unsupported currency: ${currency}`);
            }

            if (amount < minAmount) {
                throw new Error(
                    `Minimum payout amount is ${minAmount} ${currency}. Requested: ${amount} ${currency}`
                );
            }

            // 2. Check tutor's pending balance
            const tutorRef = db.collection('users').doc(tutorId);
            const tutorDoc = await tutorRef.get();

            if (!tutorDoc.exists) {
                throw new Error('Tutor not found');
            }

            const tutorData = tutorDoc.data();
            const pendingBalance = tutorData?.paymentDetails?.pendingBalance || 0;

            if (pendingBalance < amount) {
                throw new Error(
                    `Insufficient balance. Available: ${pendingBalance} ${currency}, Requested: ${amount} ${currency}`
                );
            }

            // 3. Validate bank account exists
            if (!tutorData?.paymentDetails?.bankAccount?.iban) {
                throw new Error('Bank account details not found. Please add bank details first.');
            }

            // 4. Create payout request
            const payout: TutorPayout = {
                id: '',
                tutorId,
                amount,
                currency,
                iban: tutorData.paymentDetails.bankAccount.iban,
                accountHolder: tutorData.paymentDetails.bankAccount.accountHolder,
                bankName: tutorData.paymentDetails.bankAccount.bankName,
                transactionIds: [],
                numberOfTransactions: 0,
                status: 'pending',
                requestedAt: new Date().toISOString(),
                requestedBy,
                netPayoutAmount: amount,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            const docRef = await db.collection('tutorPayouts').add(payout);
            const payoutId = docRef.id;

            console.log(`✅ Payout request created: ${payoutId} (${amount} ${currency})`);
            return payoutId;
        } catch (error) {
            console.error('❌ Error creating payout request:', error);
            throw error;
        }
    }

    /**
     * Admin approves and processes a payout
     */
    async approvePayout(payoutId: string, adminId: string): Promise<void> {
        try {
            const payoutRef = db.collection('tutorPayouts').doc(payoutId);
            const payoutDoc = await payoutRef.get();

            if (!payoutDoc.exists) {
                throw new Error('Payout not found');
            }

            const payout = payoutDoc.data() as TutorPayout;

            if (payout.status !== 'pending') {
                throw new Error(`Cannot approve payout with status: ${payout.status}`);
            }

            // Use transaction for consistency
            await db.runTransaction(async (transaction) => {
                const tutorRef = db.collection('users').doc(payout.tutorId);
                const tutorDoc = await transaction.get(tutorRef);

                if (!tutorDoc.exists) {
                    throw new Error('Tutor not found');
                }

                const tutorData = tutorDoc.data();
                const currentBalance = tutorData?.paymentDetails?.pendingBalance || 0;

                // Verify sufficient balance
                if (currentBalance < payout.amount) {
                    throw new Error(
                        `Insufficient balance. Current: ${currentBalance}, Payout: ${payout.amount}`
                    );
                }

                // Generate bank transfer ID
                const bankTransferId = this._generateBankTransferId();

                // Update payout status
                transaction.update(payoutRef, {
                    status: 'processing',
                    approvedAt: new Date().toISOString(),
                    approvedBy: adminId,
                    bankTransferId,
                    updatedAt: new Date().toISOString()
                });

                // Deduct from tutor's pending balance
                transaction.update(tutorRef, {
                    'paymentDetails.pendingBalance': currentBalance - payout.amount,
                    'paymentDetails.totalPaidOut':
                        (tutorData?.paymentDetails?.totalPaidOut || 0) + payout.amount,
                    'paymentDetails.lastPayoutDate': new Date().toISOString(),
                    'paymentDetails.lastPayoutAmount': payout.amount
                });
            });

            console.log(`✅ Payout approved: ${payoutId} (${payout.amount} ${payout.currency})`);
        } catch (error) {
            console.error('❌ Error approving payout:', error);
            throw error;
        }
    }

    /**
     * Mark payout as completed after bank transfer
     */
    async completePayout(payoutId: string, trackingNumber: string): Promise<void> {
        try {
            await db.collection('tutorPayouts').doc(payoutId).update({
                status: 'completed',
                trackingNumber,
                processedAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });

            console.log(`✅ Payout completed: ${payoutId} (Tracking: ${trackingNumber})`);
        } catch (error) {
            console.error('❌ Error completing payout:', error);
            throw error;
        }
    }

    /**
     * Reject a payout request
     */
    async rejectPayout(payoutId: string, rejectionReason: string): Promise<void> {
        try {
            const payoutRef = db.collection('tutorPayouts').doc(payoutId);
            const payoutDoc = await payoutRef.get();

            if (!payoutDoc.exists) {
                throw new Error('Payout not found');
            }

            const payout = payoutDoc.data() as TutorPayout;

            // Restore balance if it was deducted
            if (payout.status === 'processing') {
                const tutorRef = db.collection('users').doc(payout.tutorId);
                await db.runTransaction(async (transaction) => {
                    const tutorDoc = await transaction.get(tutorRef);
                    const currentBalance = tutorDoc.data()?.paymentDetails?.pendingBalance || 0;

                    transaction.update(payoutRef, {
                        status: 'rejected',
                        failureReason: rejectionReason,
                        updatedAt: new Date().toISOString()
                    });

                    transaction.update(tutorRef, {
                        'paymentDetails.pendingBalance': currentBalance + payout.amount
                    });
                });
            } else {
                await payoutRef.update({
                    status: 'rejected',
                    failureReason: rejectionReason,
                    updatedAt: new Date().toISOString()
                });
            }

            console.log(`✅ Payout rejected: ${payoutId} (Reason: ${rejectionReason})`);
        } catch (error) {
            console.error('❌ Error rejecting payout:', error);
            throw error;
        }
    }

    /**
     * Verify IBAN format by country
     */
    async verifyIBAN(iban: string, countryCode: string): Promise<boolean> {
        const ibanLengths: { [key: string]: number } = {
            'SA': 24,  // Saudi Arabia
            'AE': 23,  // UAE
            'KW': 30,  // Kuwait
            'QA': 29,  // Qatar
            'BH': 22,  // Bahrain
            'OM': 23   // Oman
        };

        const expectedLength = ibanLengths[countryCode];
        if (!expectedLength) {
            throw new Error(`Unsupported country code: ${countryCode}`);
        }

        // Remove spaces and convert to uppercase
        const normalizedIban = iban.replace(/\s/g, '').toUpperCase();

        // IBAN format: 2 letters + 2 digits + alphanumeric
        const ibanRegex = /^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/;

        if (!ibanRegex.test(normalizedIban)) {
            throw new Error('Invalid IBAN format');
        }

        if (normalizedIban.length !== expectedLength) {
            throw new Error(`Invalid IBAN length for ${countryCode}. Expected ${expectedLength}, got ${normalizedIban.length}`);
        }

        return true;
    }

    /**
     * Update tutor bank account details
     */
    async updateBankDetails(
        tutorId: string,
        iban: string,
        accountHolder: string,
        bankName: string,
        country: string,
        currency: string = 'SAR'
    ): Promise<void> {
        try {
            // Validate IBAN
            await this.verifyIBAN(iban, country);

            const tutorRef = db.collection('users').doc(tutorId);
            const tutorDoc = await tutorRef.get();

            if (!tutorDoc.exists) {
                throw new Error('Tutor not found');
            }

            await tutorRef.update({
                'paymentDetails.bankAccount': {
                    iban: iban.replace(/\s/g, '').toUpperCase(),
                    accountHolder,
                    bankName,
                    country,
                    currency,
                    verificationStatus: 'verified',
                    verifiedAt: new Date().toISOString()
                }
            });

            console.log(`✅ Bank details updated for tutor: ${tutorId}`);
        } catch (error) {
            console.error('❌ Error updating bank details:', error);
            throw error;
        }
    }

    /**
     * Get pending payouts (for admin dashboard)
     */
    async getPendingPayouts(
        limit: number = 50,
        offset: number = 0
    ): Promise<{ payouts: TutorPayout[]; total: number }> {
        try {
            const snapshot = await db.collection('tutorPayouts')
                .where('status', '==', 'pending')
                .orderBy('requestedAt', 'desc')
                .limit(limit)
                .offset(offset)
                .get();

            const payouts = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data()
            } as TutorPayout));

            return { payouts, total: payouts.length };
        } catch (error) {
            console.error('❌ Error fetching pending payouts:', error);
            throw error;
        }
    }

    /**
     * Get analytics for a date range
     */
    async getAnalytics(startDate: string, endDate: string) {
        try {
            const snapshot = await db.collection('platformCommissions')
                .where('date', '>=', startDate)
                .where('date', '<=', endDate)
                .orderBy('date', 'desc')
                .get();

            return snapshot.docs.map((doc) => doc.data());
        } catch (error) {
            console.error('❌ Error fetching analytics:', error);
            throw error;
        }
    }

    /**
     * Private helper: Update tutor balance after payment
     */
    private async _updateTutorBalance(
        tutorId: string,
        netTutorAmount: number,
        totalAmount: number
    ): Promise<void> {
        const tutorRef = db.collection('users').doc(tutorId);

        await db.runTransaction(async (transaction) => {
            const tutorDoc = await transaction.get(tutorRef);

            if (!tutorDoc.exists) {
                throw new Error('Tutor not found');
            }

            const tutorData = tutorDoc.data();
            const currentPending = tutorData?.paymentDetails?.pendingBalance || 0;
            const currentEarnings = tutorData?.paymentDetails?.totalEarnings || 0;

            transaction.update(tutorRef, {
                'paymentDetails.pendingBalance': currentPending + netTutorAmount,
                'paymentDetails.totalEarnings': currentEarnings + netTutorAmount
            });
        });
    }

    /**
     * Private helper: Deduct from tutor balance
     */
    private async _deductTutorBalance(tutorId: string, amount: number): Promise<void> {
        const tutorRef = db.collection('users').doc(tutorId);

        await db.runTransaction(async (transaction) => {
            const tutorDoc = await transaction.get(tutorRef);

            if (!tutorDoc.exists) {
                throw new Error('Tutor not found');
            }

            const tutorData = tutorDoc.data();
            const currentPending = tutorData?.paymentDetails?.pendingBalance || 0;

            if (currentPending < amount) {
                throw new Error('Insufficient balance for deduction');
            }

            transaction.update(tutorRef, {
                'paymentDetails.pendingBalance': currentPending - amount
            });
        });
    }

    /**
     * Private helper: Generate bank transfer ID
     */
    private _generateBankTransferId(): string {
        return `BT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Private helper: Record daily analytics
     */
    private async _recordAnalytics(
        currency: string,
        totalAmount: number,
        platformAmount: number
    ): Promise<void> {
        const today = new Date().toISOString().split('T')[0];
        const analyticsRef = db.collection('platformCommissions').doc(today);

        await db.runTransaction(async (transaction) => {
            const doc = await transaction.get(analyticsRef);

            if (doc.exists) {
                const data = doc.data()!;
                transaction.update(analyticsRef, {
                    totalRevenue: (data.totalRevenue || 0) + totalAmount,
                    totalCommission: (data.totalCommission || 0) + platformAmount,
                    netProfit: (data.netProfit || 0) + platformAmount,
                    transactionCount: (data.transactionCount || 0) + 1,
                    updatedAt: new Date().toISOString()
                });
            } else {
                transaction.set(analyticsRef, {
                    period: 'daily',
                    date: today,
                    totalRevenue: totalAmount,
                    totalCommission: platformAmount,
                    totalPayouts: 0,
                    netProfit: platformAmount,
                    transactionCount: 1,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }
        });
    }
}

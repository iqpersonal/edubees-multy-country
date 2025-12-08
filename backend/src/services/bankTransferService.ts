/**
 * Bank Transfer Service
 * Handles bank transfers to tutor accounts via SWIFT/ACH
 * Integrates with payment providers (Stripe, Wise, etc.)
 */

import { logger } from '../logger';
import { firebaseAdmin } from '../config/firebase';

const db = firebaseAdmin.firestore();

export interface BankTransferRequest {
    payoutId: string;
    tutorId: string;
    amount: number;
    currency: string;
    iban: string;
    accountHolder: string;
    bankName: string;
    country: string;
    description?: string;
}

export interface TransferResult {
    success: boolean;
    transferId: string;
    trackingNumber?: string;
    error?: string;
    estimatedArrival?: string;
}

/**
 * Initialize bank transfer (process payout request)
 */
export async function initiateBankTransfer(
    request: BankTransferRequest
): Promise<TransferResult> {
    try {
        const {
            payoutId,
            tutorId,
            amount,
            currency,
            iban,
            accountHolder,
            bankName,
            country,
            description
        } = request;

        // Validate inputs
        validateBankTransfer(request);

        // Log transfer initiation
        logger.info('Initiating bank transfer', {
            payoutId,
            tutorId,
            amount,
            currency,
            country
        });

        // Create transfer record
        const transferRef = db.collection('bankTransfers').doc();

        // Determine transfer method based on country/currency
        const transferMethod = getTransferMethod(country, currency);

        // Create transfer via payment provider
        let transferId: string;
        let trackingNumber: string;
        let estimatedArrival: string;

        switch (transferMethod) {
            case 'SWIFT':
                // International transfer
                const swiftResult = await processSwiftTransfer({
                    iban,
                    accountHolder,
                    bankName,
                    amount,
                    currency,
                    description: description || `Payout: ${payoutId}`
                });
                transferId = swiftResult.transferId;
                trackingNumber = swiftResult.trackingNumber;
                estimatedArrival = swiftResult.estimatedArrival;
                break;

            case 'ACH':
                // US domestic transfer
                const achResult = await processAchTransfer({
                    iban,
                    accountHolder,
                    amount,
                    currency,
                    description: description || `Payout: ${payoutId}`
                });
                transferId = achResult.transferId;
                trackingNumber = achResult.trackingNumber;
                estimatedArrival = achResult.estimatedArrival;
                break;

            case 'LOCAL':
                // Local transfer (same country)
                const localResult = await processLocalTransfer({
                    iban,
                    accountHolder,
                    amount,
                    currency,
                    country,
                    description: description || `Payout: ${payoutId}`
                });
                transferId = localResult.transferId;
                trackingNumber = localResult.trackingNumber;
                estimatedArrival = localResult.estimatedArrival;
                break;

            default:
                throw new Error(`Unknown transfer method: ${transferMethod}`);
        }

        // Store transfer record
        await transferRef.set({
            payoutId,
            tutorId,
            transferId,
            trackingNumber,
            method: transferMethod,
            amount,
            currency,
            iban,
            accountHolder,
            bankName,
            country,
            status: 'initiated',
            estimatedArrival,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });

        // Update payout status
        await db.collection('tutorPayouts').doc(payoutId).update({
            bankTransferId: transferRef.id,
            transferMethod,
            trackingNumber,
            estimatedArrival,
            status: 'processing',
            updatedAt: new Date().toISOString()
        });

        logger.info('Bank transfer initiated successfully', {
            payoutId,
            transferId,
            trackingNumber,
            method: transferMethod
        });

        return {
            success: true,
            transferId,
            trackingNumber,
            estimatedArrival
        };
    } catch (error: any) {
        logger.error('Failed to initiate bank transfer', {
            error: error.message,
            request
        });

        return {
            success: false,
            transferId: '',
            error: error.message
        };
    }
}

/**
 * Update transfer status (called by webhook from payment provider)
 */
export async function updateTransferStatus(
    transferId: string,
    status: 'processing' | 'completed' | 'failed',
    trackingNumber?: string
): Promise<void> {
    try {
        const transferQuery = await db.collection('bankTransfers')
            .where('transferId', '==', transferId)
            .limit(1)
            .get();

        if (transferQuery.empty) {
            throw new Error(`Transfer not found: ${transferId}`);
        }

        const transferDoc = transferQuery.docs[0];
        const transfer = transferDoc.data();

        // Update transfer record
        await transferDoc.ref.update({
            status,
            trackingNumber: trackingNumber || transfer.trackingNumber,
            updatedAt: new Date().toISOString(),
            ...(status === 'completed' && { completedAt: new Date().toISOString() }),
            ...(status === 'failed' && { failedAt: new Date().toISOString() })
        });

        // Update payout status
        if (transfer.payoutId) {
            const payoutStatus = status === 'completed' ? 'completed' : 'processing';
            await db.collection('tutorPayouts').doc(transfer.payoutId).update({
                status: payoutStatus,
                updatedAt: new Date().toISOString()
            });
        }

        logger.info('Transfer status updated', {
            transferId,
            status,
            payoutId: transfer.payoutId
        });
    } catch (error: any) {
        logger.error('Failed to update transfer status', {
            error: error.message,
            transferId
        });
        throw error;
    }
}

/**
 * Get transfer details
 */
export async function getTransferDetails(transferId: string): Promise<any> {
    try {
        const query = await db.collection('bankTransfers')
            .where('transferId', '==', transferId)
            .limit(1)
            .get();

        if (query.empty) {
            return null;
        }

        return {
            id: query.docs[0].id,
            ...query.docs[0].data()
        };
    } catch (error: any) {
        logger.error('Failed to get transfer details', {
            error: error.message,
            transferId
        });
        throw error;
    }
}

/**
 * SWIFT Transfer (International)
 */
async function processSwiftTransfer(data: any): Promise<any> {
    // TODO: Integrate with Stripe, Wise, or other SWIFT provider
    // For now, simulate with mock data
    return {
        transferId: `SWIFT_${Date.now()}`,
        trackingNumber: generateTrackingNumber('SWIFT'),
        estimatedArrival: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
    };
}

/**
 * ACH Transfer (US Domestic)
 */
async function processAchTransfer(data: any): Promise<any> {
    // TODO: Integrate with ACH provider (Stripe, Plaid, etc.)
    // For now, simulate with mock data
    return {
        transferId: `ACH_${Date.now()}`,
        trackingNumber: generateTrackingNumber('ACH'),
        estimatedArrival: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
    };
}

/**
 * Local Transfer (Same Country)
 */
async function processLocalTransfer(data: any): Promise<any> {
    // TODO: Integrate with local payment providers
    // For GCC countries: SAMA RTGS, ADCB, etc.
    // For now, simulate with mock data
    return {
        transferId: `LOCAL_${Date.now()}`,
        trackingNumber: generateTrackingNumber('LOCAL'),
        estimatedArrival: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString()
    };
}

/**
 * Determine transfer method based on country and currency
 */
function getTransferMethod(country: string, currency: string): 'SWIFT' | 'ACH' | 'LOCAL' {
    const localCountries = ['SA', 'AE', 'KW', 'QA', 'BH', 'OM'];
    
    if (localCountries.includes(country)) {
        return 'LOCAL';
    }

    if (country === 'US') {
        return 'ACH';
    }

    return 'SWIFT';
}

/**
 * Generate tracking number
 */
function generateTrackingNumber(method: string): string {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${method}_${timestamp}_${random}`;
}

/**
 * Validate bank transfer request
 */
function validateBankTransfer(request: BankTransferRequest): void {
    const {
        payoutId,
        tutorId,
        amount,
        currency,
        iban,
        accountHolder,
        bankName,
        country
    } = request;

    if (!payoutId || !tutorId || !amount || !currency) {
        throw new Error('Missing required fields: payoutId, tutorId, amount, currency');
    }

    if (amount <= 0) {
        throw new Error('Amount must be greater than 0');
    }

    if (!iban || !accountHolder || !bankName || !country) {
        throw new Error('Missing required bank details: iban, accountHolder, bankName, country');
    }

    // Validate IBAN format
    if (!isValidIban(iban, country)) {
        throw new Error(`Invalid IBAN format for country: ${country}`);
    }
}

/**
 * Validate IBAN format
 */
function isValidIban(iban: string, country: string): boolean {
    // Remove spaces and convert to uppercase
    const cleanIban = iban.replace(/\s/g, '').toUpperCase();

    // IBAN length by country
    const ibanLengths: { [key: string]: number } = {
        'SA': 24,
        'AE': 23,
        'KW': 30,
        'QA': 29,
        'BH': 22,
        'OM': 23,
        'US': 0 // US uses routing/account numbers, not IBAN
    };

    const expectedLength = ibanLengths[country];
    if (expectedLength && cleanIban.length !== expectedLength) {
        return false;
    }

    // Basic IBAN validation (starts with country code, followed by check digits)
    const ibanRegex = /^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/;
    return ibanRegex.test(cleanIban);
}

/**
 * Retry failed transfer
 */
export async function retryFailedTransfer(transferId: string): Promise<TransferResult> {
    try {
        const transfer = await getTransferDetails(transferId);

        if (!transfer) {
            return {
                success: false,
                transferId,
                error: 'Transfer not found'
            };
        }

        if (transfer.status !== 'failed') {
            return {
                success: false,
                transferId,
                error: `Cannot retry transfer with status: ${transfer.status}`
            };
        }

        // Retry the transfer
        const result = await initiateBankTransfer({
            payoutId: transfer.payoutId,
            tutorId: transfer.tutorId,
            amount: transfer.amount,
            currency: transfer.currency,
            iban: transfer.iban,
            accountHolder: transfer.accountHolder,
            bankName: transfer.bankName,
            country: transfer.country
        });

        return result;
    } catch (error: any) {
        logger.error('Failed to retry transfer', {
            error: error.message,
            transferId
        });

        return {
            success: false,
            transferId,
            error: error.message
        };
    }
}

/**
 * Error Recovery and Retry Service
 * Handles failed operations with exponential backoff retry logic
 */

import { firebaseAdmin } from '../config/firebase';
import { logger } from '../logger';

const db = firebaseAdmin.firestore();

export type RetryableOperation = 
    | 'email_send'
    | 'bank_transfer'
    | 'webhook_delivery'
    | 'payment_processing'
    | 'payout_processing'
    | 'balance_update';

export interface FailedOperation {
    operationId: string;
    operationType: RetryableOperation;
    data: any;
    error: string;
    attempts: number;
    maxRetries: number;
    lastAttemptAt: string;
    nextRetryAt: string;
    backoffMultiplier: number;
    status: 'pending' | 'retrying' | 'failed' | 'recovered';
    createdAt: string;
    updatedAt: string;
}

/**
 * Record a failed operation for retry
 */
export async function recordFailedOperation(
    operationType: RetryableOperation,
    data: any,
    error: string,
    maxRetries: number = 5
): Promise<string> {
    try {
        const operationRef = db.collection('failedOperations').doc();
        const now = new Date();

        // Calculate next retry time (exponential backoff: 2^attempts seconds)
        const baseDelay = 2000; // 2 seconds
        const delayMs = baseDelay * Math.pow(2, 0); // First attempt: 2 seconds
        const nextRetryAt = new Date(now.getTime() + delayMs);

        const failedOp: FailedOperation = {
            operationId: operationRef.id,
            operationType,
            data,
            error,
            attempts: 0,
            maxRetries,
            lastAttemptAt: now.toISOString(),
            nextRetryAt: nextRetryAt.toISOString(),
            backoffMultiplier: 2,
            status: 'pending',
            createdAt: now.toISOString(),
            updatedAt: now.toISOString()
        };

        await operationRef.set(failedOp);

        logger.warn('Failed operation recorded', {
            operationId: operationRef.id,
            operationType,
            error,
            nextRetryAt: nextRetryAt.toISOString()
        });

        return operationRef.id;
    } catch (error: any) {
        logger.error('Failed to record failed operation', {
            error: error.message,
            operationType
        });
        throw error;
    }
}

/**
 * Retry pending operations
 */
export async function retryPendingOperations(): Promise<{
    processed: number;
    succeeded: number;
    failed: number;
}> {
    try {
        const now = new Date();

        // Find pending operations that are ready for retry
        const query = await db.collection('failedOperations')
            .where('status', 'in', ['pending', 'retrying'])
            .where('nextRetryAt', '<=', now)
            .limit(50)
            .get();

        logger.info('Found pending operations for retry', {
            count: query.size
        });

        let processed = 0;
        let succeeded = 0;
        let failed = 0;

        for (const doc of query.docs) {
            const operation = doc.data() as FailedOperation;

            try {
                // Attempt to recover/retry the operation
                const success = await retryOperation(operation);

                if (success) {
                    // Mark as recovered
                    await doc.ref.update({
                        status: 'recovered',
                        updatedAt: new Date().toISOString()
                    });
                    succeeded++;
                } else {
                    // Schedule next retry
                    const nextAttempt = operation.attempts + 1;
                    
                    if (nextAttempt < operation.maxRetries) {
                        // Calculate exponential backoff
                        const baseDelay = 2000; // 2 seconds
                        const delayMs = baseDelay * Math.pow(operation.backoffMultiplier, nextAttempt);
                        const nextRetryAt = new Date(now.getTime() + delayMs);

                        await doc.ref.update({
                            status: 'retrying',
                            attempts: nextAttempt,
                            lastAttemptAt: now.toISOString(),
                            nextRetryAt: nextRetryAt.toISOString(),
                            updatedAt: now.toISOString()
                        });

                        logger.info('Operation rescheduled for retry', {
                            operationId: operation.operationId,
                            operationType: operation.operationType,
                            attempt: nextAttempt,
                            nextRetryIn: Math.round(delayMs / 1000)
                        });
                    } else {
                        // Max retries exceeded
                        await doc.ref.update({
                            status: 'failed',
                            updatedAt: now.toISOString()
                        });

                        logger.error('Operation failed after max retries', {
                            operationId: operation.operationId,
                            operationType: operation.operationType,
                            attempts: nextAttempt,
                            maxRetries: operation.maxRetries
                        });

                        failed++;
                    }
                }

                processed++;
            } catch (error: any) {
                logger.error('Error retrying operation', {
                    operationId: operation.operationId,
                    error: error.message
                });
                failed++;
            }
        }

        logger.info('Retry batch completed', {
            processed,
            succeeded,
            failed
        });

        return { processed, succeeded, failed };
    } catch (error: any) {
        logger.error('Failed to retry pending operations', {
            error: error.message
        });
        throw error;
    }
}

/**
 * Retry a specific operation
 */
async function retryOperation(operation: FailedOperation): Promise<boolean> {
    try {
        switch (operation.operationType) {
            case 'email_send':
                return await retryEmailSend(operation.data);

            case 'bank_transfer':
                return await retryBankTransfer(operation.data);

            case 'webhook_delivery':
                return await retryWebhookDelivery(operation.data);

            case 'payment_processing':
                return await retryPaymentProcessing(operation.data);

            case 'payout_processing':
                return await retryPayoutProcessing(operation.data);

            case 'balance_update':
                return await retryBalanceUpdate(operation.data);

            default:
                logger.warn('Unknown operation type for retry', {
                    operationType: operation.operationType
                });
                return false;
        }
    } catch (error: any) {
        logger.error('Error in retry operation', {
            error: error.message,
            operationType: operation.operationType
        });
        return false;
    }
}

/**
 * Retry email send
 */
async function retryEmailSend(data: any): Promise<boolean> {
    try {
        const { sendEmail } = require('./email/emailService');
        return await sendEmail({
            to: data.to,
            template: data.template,
            retries: 0
        });
    } catch (error) {
        logger.debug('Email send retry failed', { error: (error as any).message });
        return false;
    }
}

/**
 * Retry bank transfer
 */
async function retryBankTransfer(data: any): Promise<boolean> {
    try {
        const { retryFailedTransfer } = require('./bankTransferService');
        const result = await retryFailedTransfer(data.transferId);
        return result.success;
    } catch (error) {
        logger.debug('Bank transfer retry failed', { error: (error as any).message });
        return false;
    }
}

/**
 * Retry webhook delivery
 */
async function retryWebhookDelivery(data: any): Promise<boolean> {
    try {
        // Webhook delivery is already handled by sendToWebhook with retries
        // This is a fallback for extreme cases
        const { sendToWebhook } = require('./paymentStatusCallback');
        await sendToWebhook(data.webhookUrl, data.callback);
        return true;
    } catch (error) {
        logger.debug('Webhook delivery retry failed', { error: (error as any).message });
        return false;
    }
}

/**
 * Retry payment processing
 */
async function retryPaymentProcessing(data: any): Promise<boolean> {
    try {
        const { handlePaymentCompleted } = require('./webhookHandlers');
        await handlePaymentCompleted(data.paymentData);
        return true;
    } catch (error) {
        logger.debug('Payment processing retry failed', { error: (error as any).message });
        return false;
    }
}

/**
 * Retry payout processing
 */
async function retryPayoutProcessing(data: any): Promise<boolean> {
    try {
        // Retry payout state transitions
        if (data.action === 'approve') {
            const { handlePayoutApproved } = require('./webhookHandlers');
            await handlePayoutApproved(data.payoutData);
        } else if (data.action === 'complete') {
            const { handlePayoutCompleted } = require('./webhookHandlers');
            await handlePayoutCompleted(data.payoutData);
        } else if (data.action === 'reject') {
            const { handlePayoutRejected } = require('./webhookHandlers');
            await handlePayoutRejected(data.payoutData);
        }
        return true;
    } catch (error) {
        logger.debug('Payout processing retry failed', { error: (error as any).message });
        return false;
    }
}

/**
 * Retry balance update
 */
async function retryBalanceUpdate(data: any): Promise<boolean> {
    try {
        // Retry Firestore balance updates
        await db.collection('users').doc(data.userId).update(data.updates);
        return true;
    } catch (error) {
        logger.debug('Balance update retry failed', { error: (error as any).message });
        return false;
    }
}

/**
 * Get failed operation details
 */
export async function getFailedOperationDetails(operationId: string): Promise<FailedOperation | null> {
    try {
        const doc = await db.collection('failedOperations').doc(operationId).get();
        
        if (!doc.exists) {
            return null;
        }

        return doc.data() as FailedOperation;
    } catch (error: any) {
        logger.error('Failed to get operation details', {
            error: error.message,
            operationId
        });
        throw error;
    }
}

/**
 * List failed operations by type and status
 */
export async function listFailedOperations(
    operationType?: RetryableOperation,
    status?: 'pending' | 'retrying' | 'failed' | 'recovered'
): Promise<FailedOperation[]> {
    try {
        let query: any = db.collection('failedOperations');

        if (operationType) {
            query = query.where('operationType', '==', operationType);
        }

        if (status) {
            query = query.where('status', '==', status);
        }

        const snapshot = await query.orderBy('createdAt', 'desc').limit(100).get();

        return snapshot.docs.map((doc: any) => doc.data() as FailedOperation);
    } catch (error: any) {
        logger.error('Failed to list failed operations', {
            error: error.message,
            operationType,
            status
        });
        throw error;
    }
}

/**
 * Manual recovery: Retry a specific failed operation immediately
 */
export async function manualRetryOperation(operationId: string): Promise<boolean> {
    try {
        const docRef = db.collection('failedOperations').doc(operationId);
        const doc = await docRef.get();

        if (!doc.exists) {
            throw new Error('Operation not found');
        }

        const operation = doc.data() as FailedOperation;

        // Attempt recovery
        const success = await retryOperation(operation);

        if (success) {
            await docRef.update({
                status: 'recovered',
                updatedAt: new Date().toISOString()
            });

            logger.info('Manual operation recovery succeeded', {
                operationId,
                operationType: operation.operationType
            });
        } else {
            logger.warn('Manual operation recovery failed', {
                operationId,
                operationType: operation.operationType
            });
        }

        return success;
    } catch (error: any) {
        logger.error('Failed to manually retry operation', {
            error: error.message,
            operationId
        });
        throw error;
    }
}

/**
 * Delete a failed operation
 */
export async function deleteFailedOperation(operationId: string): Promise<void> {
    try {
        await db.collection('failedOperations').doc(operationId).delete();

        logger.info('Failed operation deleted', {
            operationId
        });
    } catch (error: any) {
        logger.error('Failed to delete operation', {
            error: error.message,
            operationId
        });
        throw error;
    }
}

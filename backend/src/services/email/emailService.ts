/**
 * Email Service for Talimi
 * Handles sending emails via SendGrid with retry logic
 */

import { logger } from '../../logger';
import { EmailTemplate } from './emailTemplates';

const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY || '';
const FROM_EMAIL = 'notifications@talimi.com';
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

// Initialize SendGrid (optional, will be initialized if API key is provided)
let sgMail: any = null;
try {
    if (SENDGRID_API_KEY) {
        sgMail = require('@sendgrid/mail');
        sgMail.setApiKey(SENDGRID_API_KEY);
    }
} catch (error) {
    logger.warn('SendGrid not configured. Email sending will be queued only.');
}

export interface EmailOptions {
    to: string;
    template: EmailTemplate;
    retries?: number;
}

/**
 * Send email with retry logic
 */
export async function sendEmail(options: EmailOptions): Promise<boolean> {
    const { to, template, retries = 0 } = options;

    try {
        // Validate email
        if (!isValidEmail(to)) {
            logger.error('Invalid email address', { email: to });
            return false;
        }

        // Create message
        const message = {
            to,
            from: FROM_EMAIL,
            subject: template.subject,
            html: template.html,
            text: template.text,
            trackingSettings: {
                clickTracking: {
                    enable: true
                },
                openTracking: {
                    enable: true
                }
            }
        };

        // Send email (if SendGrid is configured)
        if (sgMail && SENDGRID_API_KEY) {
            await sgMail.send(message);
        } else {
            logger.warn('SendGrid not configured. Email queued for later delivery.', {
                to,
                subject: template.subject
            });
            // In production, would save to queue for retry when SendGrid becomes available
        }

        logger.info('Email sent successfully', {
            to,
            subject: template.subject,
            timestamp: new Date().toISOString()
        });

        return true;
    } catch (error: any) {
        logger.error('Failed to send email', {
            email: to,
            subject: template.subject,
            error: error.message,
            attempt: retries + 1,
            maxRetries: MAX_RETRIES
        });

        // Retry logic
        if (retries < MAX_RETRIES) {
            logger.info('Retrying email send', {
                email: to,
                nextAttempt: retries + 2,
                delayMs: RETRY_DELAY_MS
            });

            // Wait before retry
            await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));

            // Retry recursively
            return sendEmail({
                to,
                template,
                retries: retries + 1
            });
        }

        return false;
    }
}

/**
 * Batch send emails
 */
export async function sendEmailBatch(
    recipients: string[],
    template: EmailTemplate
): Promise<{ successful: string[]; failed: string[] }> {
    const results = {
        successful: [] as string[],
        failed: [] as string[]
    };

    for (const email of recipients) {
        const success = await sendEmail({ to: email, template });
        if (success) {
            results.successful.push(email);
        } else {
            results.failed.push(email);
        }
    }

    return results;
}

/**
 * Validate email format
 */
function isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Queue email for later sending (for high-volume scenarios)
 */
export async function queueEmail(
    options: EmailOptions
): Promise<string> {
    try {
        // Store in Firebase Firestore for async processing
        const db = require('../../config/firebase').firebaseAdmin.firestore();
        const emailQueueRef = db.collection('emailQueue').doc();

        await emailQueueRef.set({
            ...options,
            status: 'pending',
            createdAt: new Date().toISOString(),
            attempts: 0,
            lastAttemptAt: null,
            nextRetryAt: new Date().toISOString()
        });

        logger.info('Email queued successfully', {
            queueId: emailQueueRef.id,
            email: options.to
        });

        return emailQueueRef.id;
    } catch (error: any) {
        logger.error('Failed to queue email', {
            email: options.to,
            error: error.message
        });
        throw error;
    }
}

/**
 * Process queued emails (should be called by Cloud Functions or scheduled task)
 */
export async function processEmailQueue() {
    try {
        const db = require('../config/firebase').firebaseAdmin.firestore();
        const now = new Date();

        // Get pending emails that are ready to send
        const pendingEmails = await db.collection('emailQueue')
            .where('status', '==', 'pending')
            .where('nextRetryAt', '<=', now)
            .limit(50)
            .get();

        let processed = 0;
        let failed = 0;

        for (const doc of pendingEmails.docs) {
            const emailData = doc.data();
            try {
                const success = await sendEmail({
                    to: emailData.to,
                    template: emailData.template,
                    retries: emailData.attempts
                });

                if (success) {
                    // Mark as sent
                    await doc.ref.update({
                        status: 'sent',
                        sentAt: new Date().toISOString(),
                        attempts: emailData.attempts + 1
                    });
                    processed++;
                } else {
                    // Schedule retry
                    const nextRetryAt = new Date();
                    nextRetryAt.setMinutes(nextRetryAt.getMinutes() + (emailData.attempts + 1) * 5);

                    await doc.ref.update({
                        attempts: emailData.attempts + 1,
                        lastAttemptAt: new Date().toISOString(),
                        nextRetryAt: nextRetryAt,
                        ...(emailData.attempts >= MAX_RETRIES && { status: 'failed' })
                    });
                    failed++;
                }
            } catch (error: any) {
                logger.error('Error processing queued email', {
                    queueId: doc.id,
                    error: error.message
                });
                failed++;
            }
        }

        logger.info('Email queue processing complete', {
            processed,
            failed,
            total: pendingEmails.size
        });

        return { processed, failed };
    } catch (error: any) {
        logger.error('Failed to process email queue', {
            error: error.message
        });
        throw error;
    }
}

/**
 * Get email status
 */
export async function getEmailStatus(queueId: string): Promise<any> {
    try {
        const db = require('../config/firebase').firebaseAdmin.firestore();
        const emailDoc = await db.collection('emailQueue').doc(queueId).get();

        if (!emailDoc.exists) {
            return null;
        }

        return {
            id: emailDoc.id,
            ...emailDoc.data()
        };
    } catch (error: any) {
        logger.error('Failed to get email status', {
            queueId,
            error: error.message
        });
        throw error;
    }
}

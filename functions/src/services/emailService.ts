import * as admin from 'firebase-admin';

const db = admin.firestore();

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  templateId?: string;
}

interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

// SendGrid is optional - gracefully handle missing config
let sgMail: any = null;
try {
  sgMail = require('@sendgrid/mail');
  if (process.env.SENDGRID_API_KEY) {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  } else {
    sgMail = null;
  }
} catch {
  sgMail = null;
}

const FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL || 'noreply@edubees.com';

export function generatePaymentConfirmationEmail(studentName: string, amount: number, bookingId: string): EmailOptions {
  return {
    to: '', // filled by caller
    subject: `Payment Confirmed - ₹${amount}`,
    html: `
      <h2>Payment Confirmed</h2>
      <p>Dear ${studentName},</p>
      <p>Your payment of <strong>₹${amount}</strong> for booking <strong>${bookingId}</strong> has been confirmed.</p>
      <p>Thank you for using EduBees!</p>
    `.trim(),
  };
}

export function generatePayoutRequestEmail(tutorName: string, amount: number, payoutId: string): EmailOptions {
  return {
    to: '',
    subject: `Payout Request Received - ₹${amount}`,
    html: `
      <h2>Payout Request Received</h2>
      <p>Dear ${tutorName},</p>
      <p>Your payout request of <strong>₹${amount}</strong> (ID: ${payoutId}) has been received and is being processed.</p>
      <p>You will be notified once the payout is approved and transferred.</p>
    `.trim(),
  };
}

export function generatePayoutCompletedEmail(tutorName: string, amount: number, trackingNumber: string): EmailOptions {
  return {
    to: '',
    subject: `Payout Completed - ₹${amount}`,
    html: `
      <h2>Payout Completed</h2>
      <p>Dear ${tutorName},</p>
      <p>Your payout of <strong>₹${amount}</strong> has been transferred to your bank account.</p>
      <p>Tracking Number: <strong>${trackingNumber}</strong></p>
    `.trim(),
  };
}

export async function sendEmail(options: EmailOptions): Promise<EmailResult> {
  // Queue in Firestore for audit trail
  const emailDoc = await db.collection('emailQueue').add({
    ...options,
    status: 'queued',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  if (!sgMail) {
    // No SendGrid configured - just queue it
    return { success: true, messageId: emailDoc.id };
  }

  try {
    const [response] = await sgMail.send({
      to: options.to,
      from: FROM_EMAIL,
      subject: options.subject,
      html: options.html,
    });

    await emailDoc.update({ 
      status: 'sent', 
      messageId: response?.headers?.['x-message-id'] || emailDoc.id,
      sentAt: admin.firestore.FieldValue.serverTimestamp() 
    });

    return { success: true, messageId: response?.headers?.['x-message-id'] || emailDoc.id };
  } catch (error: any) {
    await emailDoc.update({ status: 'failed', error: error.message });
    return { success: false, error: error.message };
  }
}

export async function queueEmail(options: EmailOptions): Promise<{ success: boolean; queueId: string }> {
  const doc = await db.collection('emailQueue').add({
    ...options,
    status: 'queued',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
  return { success: true, queueId: doc.id };
}

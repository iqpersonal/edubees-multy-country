import * as admin from 'firebase-admin';

const db = admin.firestore();

interface WebhookPayload {
  event: string;
  payoutId: string;
  trackingNumber?: string;
  reason?: string;
  timestamp?: string;
}

export async function handlePayoutApproval(payload: WebhookPayload): Promise<{ success: boolean; error?: string }> {
  const { payoutId } = payload;
  
  const payoutRef = db.collection('tutorPayouts').doc(payoutId);
  const payoutDoc = await payoutRef.get();
  
  if (!payoutDoc.exists) {
    return { success: false, error: `Payout ${payoutId} not found` };
  }

  await payoutRef.update({
    status: 'processing',
    approvedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { success: true };
}

export async function handlePayoutCompletion(payload: WebhookPayload): Promise<{ success: boolean; error?: string }> {
  const { payoutId, trackingNumber } = payload;
  
  const payoutRef = db.collection('tutorPayouts').doc(payoutId);
  const payoutDoc = await payoutRef.get();
  
  if (!payoutDoc.exists) {
    return { success: false, error: `Payout ${payoutId} not found` };
  }

  const data = payoutDoc.data()!;

  await payoutRef.update({
    status: 'completed',
    trackingNumber: trackingNumber || '',
    processedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // Update tutor's payment details
  const userRef = db.collection('users').doc(data.tutorId);
  await userRef.update({
    'paymentDetails.totalPaidOut': admin.firestore.FieldValue.increment(data.amount),
    'paymentDetails.pendingBalance': admin.firestore.FieldValue.increment(-data.amount),
    'paymentDetails.lastPayoutDate': new Date().toISOString(),
    'paymentDetails.lastPayoutAmount': data.amount,
  });

  return { success: true };
}

export async function handlePayoutRejection(payload: WebhookPayload): Promise<{ success: boolean; error?: string }> {
  const { payoutId, reason } = payload;
  
  const payoutRef = db.collection('tutorPayouts').doc(payoutId);
  const payoutDoc = await payoutRef.get();
  
  if (!payoutDoc.exists) {
    return { success: false, error: `Payout ${payoutId} not found` };
  }

  const data = payoutDoc.data()!;

  await payoutRef.update({
    status: 'rejected',
    rejectionReason: reason || 'No reason provided',
  });

  // Restore balance to tutor
  const userRef = db.collection('users').doc(data.tutorId);
  await userRef.update({
    'paymentDetails.pendingBalance': admin.firestore.FieldValue.increment(data.amount),
  });

  return { success: true };
}

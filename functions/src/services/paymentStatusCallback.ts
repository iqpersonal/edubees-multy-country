import * as admin from 'firebase-admin';

const db = admin.firestore();

interface PaymentStatusUpdate {
  bookingId: string;
  status: 'confirmed' | 'failed' | 'refunded';
  transactionId?: string;
  amount?: number;
}

export async function broadcastPaymentStatus(update: PaymentStatusUpdate): Promise<{ success: boolean; error?: string }> {
  const { bookingId, status, transactionId, amount } = update;

  // Use "bookings" collection (not "booking")
  const bookingRef = db.collection('bookings').doc(bookingId);
  const bookingDoc = await bookingRef.get();

  if (!bookingDoc.exists) {
    return { success: false, error: `Booking ${bookingId} not found` };
  }

  const updateData: Record<string, any> = {
    paymentStatus: status,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  if (transactionId) updateData.transactionId = transactionId;
  if (amount) updateData.paidAmount = amount;
  if (status === 'confirmed') updateData.paidAt = admin.firestore.FieldValue.serverTimestamp();

  await bookingRef.update(updateData);

  return { success: true };
}

export async function listWebhookSubscriptions(): Promise<{ subscriptions: string[] }> {
  // Return active webhook event types
  return {
    subscriptions: [
      'payment.confirmed',
      'payment.failed',
      'payment.refunded',
      'payout.approved',
      'payout.completed',
      'payout.rejected',
    ],
  };
}

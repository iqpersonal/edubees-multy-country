import * as admin from 'firebase-admin';

const db = admin.firestore();

interface FailedOperation {
  operationId: string;
  type: string;
  payload: Record<string, any>;
  error: string;
  retryCount: number;
  maxRetries: number;
  lastAttemptAt: string;
  status: 'failed' | 'retrying' | 'recovered' | 'abandoned';
}

export function calculateBackoff(retryCount: number, baseMs: number = 1000): number {
  // Exponential backoff with jitter: base * 2^retryCount + random jitter
  const exponential = baseMs * Math.pow(2, retryCount);
  const jitter = Math.random() * baseMs;
  return Math.min(exponential + jitter, 60000); // cap at 60s
}

export async function recordFailedOperation(
  type: string,
  payload: Record<string, any>,
  error: string,
  maxRetries: number = 3
): Promise<string> {
  const operationId = `op_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

  await db.collection('failedOperations').doc(operationId).set({
    operationId,
    type,
    payload,
    error,
    retryCount: 0,
    maxRetries,
    lastAttemptAt: new Date().toISOString(),
    status: 'failed',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return operationId;
}

export async function retryOperation(
  operationId: string,
  executor: (payload: Record<string, any>) => Promise<void>
): Promise<{ success: boolean; error?: string }> {
  const opRef = db.collection('failedOperations').doc(operationId);
  const opDoc = await opRef.get();

  if (!opDoc.exists) {
    return { success: false, error: `Operation ${operationId} not found` };
  }

  const data = opDoc.data() as FailedOperation;

  if (data.retryCount >= data.maxRetries) {
    await opRef.update({ status: 'abandoned' });
    return { success: false, error: 'Max retries exceeded' };
  }

  await opRef.update({
    status: 'retrying',
    retryCount: data.retryCount + 1,
    lastAttemptAt: new Date().toISOString(),
  });

  try {
    await executor(data.payload);
    await opRef.update({ status: 'recovered' });
    return { success: true };
  } catch (err: any) {
    await opRef.update({
      status: 'failed',
      error: err.message,
    });
    return { success: false, error: err.message };
  }
}

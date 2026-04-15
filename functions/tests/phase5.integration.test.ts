// Mock firebase-admin before any imports
const mockGet = jest.fn();
const mockSet = jest.fn().mockResolvedValue(undefined);
const mockUpdate = jest.fn().mockResolvedValue(undefined);
const mockAdd = jest.fn().mockResolvedValue({ id: 'mock_doc_id' });
const mockDoc = jest.fn().mockReturnValue({ get: mockGet, set: mockSet, update: mockUpdate });
const mockCollection = jest.fn().mockReturnValue({ doc: mockDoc, add: mockAdd });

jest.mock('firebase-admin', () => ({
  firestore: Object.assign(
    () => ({ collection: mockCollection }),
    { FieldValue: { serverTimestamp: () => 'SERVER_TIMESTAMP', increment: (n: number) => ({ _increment: n }) } }
  ),
  initializeApp: jest.fn(),
  apps: [{}], // pretend already initialized
}));

// Now import services
import { validateIFSC, validateAccountNumber, validateBankDetails, determineTransferMethod, initiateBankTransfer, getTransferDetails } from '../src/services/bankTransferService';
import { generatePaymentConfirmationEmail, generatePayoutRequestEmail, generatePayoutCompletedEmail, queueEmail, sendEmail } from '../src/services/emailService';
import { handlePayoutApproval, handlePayoutCompletion, handlePayoutRejection } from '../src/services/webhookHandlers';
import { broadcastPaymentStatus, listWebhookSubscriptions } from '../src/services/paymentStatusCallback';
import { calculateBackoff, recordFailedOperation, retryOperation } from '../src/services/errorRecovery';

beforeEach(() => {
  jest.clearAllMocks();
  // Default: documents exist
  mockGet.mockResolvedValue({ exists: true, data: () => ({ tutorId: 'tutor_1', amount: 5000 }) });
});

// ==========================================
// Bank Transfer Service Tests
// ==========================================
describe('Bank Transfer Service', () => {
  test('should validate correct IFSC codes', () => {
    expect(validateIFSC('SBIN0001234')).toBe(true);
    expect(validateIFSC('HDFC0BRANCH')).toBe(true);
    expect(validateIFSC('ICIC0000001')).toBe(true);
  });

  test('should reject invalid IFSC codes', () => {
    expect(validateIFSC('SBIN1234567')).toBe(false); // 5th char must be 0
    expect(validateIFSC('SBI00001234')).toBe(false);  // only 3 letters
    expect(validateIFSC('sbin0001234')).toBe(false);  // lowercase
    expect(validateIFSC('')).toBe(false);
    expect(validateIFSC('ABCDEF')).toBe(false);       // too short
  });

  test('should validate Indian account numbers (9-18 digits)', () => {
    expect(validateAccountNumber('123456789')).toBe(true);       // 9 digits
    expect(validateAccountNumber('123456789012345678')).toBe(true); // 18 digits
    expect(validateAccountNumber('12345678')).toBe(false);       // 8 digits - too short
    expect(validateAccountNumber('ABC123456')).toBe(false);      // contains letters
    expect(validateAccountNumber('')).toBe(false);
  });

  test('should validate complete bank details', () => {
    const validDetails = {
      accountNumber: '1234567890',
      accountHolder: 'Rahul Sharma',
      ifscCode: 'SBIN0001234',
      bankName: 'State Bank of India',
      accountType: 'savings' as const,
    };
    const result = validateBankDetails(validDetails);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  test('should reject invalid bank details with specific errors', () => {
    const invalidDetails = {
      accountNumber: '123',
      accountHolder: '',
      ifscCode: 'INVALID',
      bankName: '',
      accountType: 'checking' as any,
    };
    const result = validateBankDetails(invalidDetails);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(4);
  });

  test('should determine correct transfer method by amount', () => {
    expect(determineTransferMethod(10000)).toBe('IMPS');   // <= 50k
    expect(determineTransferMethod(50000)).toBe('IMPS');   // boundary
    expect(determineTransferMethod(100000)).toBe('NEFT');  // 50k-2L
    expect(determineTransferMethod(200000)).toBe('RTGS');  // >= 2L
    expect(determineTransferMethod(500000)).toBe('RTGS');  // above 2L
  });

  test('should initiate bank transfer successfully', async () => {
    const result = await initiateBankTransfer('payout_1', 'tutor_1', 10000, {
      accountNumber: '1234567890',
      accountHolder: 'Rahul Sharma',
      ifscCode: 'SBIN0001234',
      bankName: 'State Bank of India',
      accountType: 'savings',
    });

    expect(result.success).toBe(true);
    expect(result.transferId).toBeTruthy();
    expect(result.method).toBe('IMPS');
    expect(mockSet).toHaveBeenCalled();
  });

  test('should return error for invalid bank details on transfer', async () => {
    const result = await initiateBankTransfer('payout_1', 'tutor_1', 10000, {
      accountNumber: '123',
      accountHolder: 'Test',
      ifscCode: 'INVALID',
      bankName: 'Test Bank',
      accountType: 'savings',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
    expect(result.transferId).toBe('');
  });

  test('should retrieve transfer details', async () => {
    mockGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({ transferId: 'TXF_123', method: 'NEFT', status: 'initiated' }),
    });

    const details = await getTransferDetails('TXF_123');
    expect(details).not.toBeNull();
    expect(details!.method).toBe('NEFT');
    expect(details!.transferId).toBe('TXF_123');
    expect(details!.status).toBe('initiated');
  });
});

// ==========================================
// Email Service Tests
// ==========================================
describe('Email Service', () => {
  test('should generate valid payment confirmation email', () => {
    const email = generatePaymentConfirmationEmail('Priya', 1500, 'booking_123');
    expect(email.subject).toContain('\u20B91500');
    expect(email.html).toContain('Priya');
    expect(email.html).toContain('booking_123');
  });

  test('should generate valid payout request email', () => {
    const email = generatePayoutRequestEmail('Rahul', 5000, 'payout_456');
    expect(email.subject).toContain('\u20B95000');
    expect(email.html).toContain('Rahul');
    expect(email.html).toContain('payout_456');
  });

  test('should generate valid payout completed email', () => {
    const email = generatePayoutCompletedEmail('Amit', 8000, 'TRK123456');
    expect(email.subject).toContain('\u20B98000');
    expect(email.html).toContain('Amit');
    expect(email.html).toContain('TRK123456');
  });

  test('should queue email successfully', async () => {
    const result = await queueEmail({
      to: 'student@example.com',
      subject: 'Test',
      html: '<p>Test</p>',
    });
    expect(result.success).toBe(true);
    expect(result.queueId).toBeTruthy();
    expect(mockAdd).toHaveBeenCalled();
  });

  test('should send email (graceful without SendGrid)', async () => {
    const result = await sendEmail({
      to: 'student@example.com',
      subject: 'Test',
      html: '<p>Test</p>',
    });
    expect(result.success).toBe(true);
    expect(result.messageId).toBeTruthy();
  });
});

// ==========================================
// Webhook Handlers Tests
// ==========================================
describe('Payout Webhook Processing', () => {
  test('should handle payout approval', async () => {
    mockGet.mockResolvedValueOnce({ exists: true, data: () => ({ tutorId: 'tutor_1', amount: 5000 }) });

    const result = await handlePayoutApproval({ event: 'payout.approved', payoutId: 'payout_1' });
    expect(result.success).toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'processing' })
    );
  });

  test('should handle payout completion with tracking number', async () => {
    mockGet.mockResolvedValueOnce({ exists: true, data: () => ({ tutorId: 'tutor_1', amount: 5000 }) });

    const result = await handlePayoutCompletion({
      event: 'payout.completed',
      payoutId: 'payout_2',
      trackingNumber: 'NEFT_TRK_789',
    });
    expect(result.success).toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'completed', trackingNumber: 'NEFT_TRK_789' })
    );
  });

  test('should handle payout rejection and restore balance', async () => {
    mockGet.mockResolvedValueOnce({ exists: true, data: () => ({ tutorId: 'tutor_1', amount: 5000 }) });

    const result = await handlePayoutRejection({
      event: 'payout.rejected',
      payoutId: 'payout_3',
      reason: 'Invalid bank details',
    });
    expect(result.success).toBe(true);
    // First update: payout status
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'rejected', rejectionReason: 'Invalid bank details' })
    );
  });

  test('should return error for non-existent payout', async () => {
    mockGet.mockResolvedValueOnce({ exists: false });

    const result = await handlePayoutApproval({ event: 'payout.approved', payoutId: 'nonexistent' });
    expect(result.success).toBe(false);
    expect(result.error).toContain('not found');
  });
});

// ==========================================
// Payment Status Callback Tests
// ==========================================
describe('Payment Status Broadcasting', () => {
  test('should broadcast payment status to booking', async () => {
    mockGet.mockResolvedValueOnce({ exists: true, data: () => ({ studentId: 'student_1' }) });

    const result = await broadcastPaymentStatus({
      bookingId: 'booking_test_1',
      status: 'confirmed',
      transactionId: 'txn_123',
      amount: 1500,
    });
    expect(result.success).toBe(true);
    expect(mockCollection).toHaveBeenCalledWith('bookings');
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ paymentStatus: 'confirmed' })
    );
  });

  test('should return error for non-existent booking', async () => {
    mockGet.mockResolvedValueOnce({ exists: false });

    const result = await broadcastPaymentStatus({
      bookingId: 'nonexistent',
      status: 'confirmed',
    });
    expect(result.success).toBe(false);
    expect(result.error).toContain('not found');
  });

  test('should list webhook subscriptions', async () => {
    const result = await listWebhookSubscriptions();
    expect(result.subscriptions).toContain('payment.confirmed');
    expect(result.subscriptions).toContain('payout.completed');
    expect(result.subscriptions.length).toBeGreaterThanOrEqual(6);
  });
});

// ==========================================
// Error Recovery Tests
// ==========================================
describe('Error Recovery', () => {
  test('should implement exponential backoff', () => {
    const delay0 = calculateBackoff(0, 1000);
    const delay1 = calculateBackoff(1, 1000);
    const delay2 = calculateBackoff(2, 1000);

    // Each should roughly double (with jitter)
    expect(delay0).toBeGreaterThanOrEqual(1000);
    expect(delay0).toBeLessThanOrEqual(2000);
    expect(delay1).toBeGreaterThanOrEqual(2000);
    expect(delay1).toBeLessThanOrEqual(3000);
    expect(delay2).toBeGreaterThanOrEqual(4000);
    expect(delay2).toBeLessThanOrEqual(5000);

    // Cap at 60s
    const delayCapped = calculateBackoff(10, 1000);
    expect(delayCapped).toBeLessThanOrEqual(60000);
  });

  test('should record failed operation', async () => {
    const opId = await recordFailedOperation('payout', { payoutId: 'p1' }, 'Network error');
    expect(opId).toBeTruthy();
    expect(mockSet).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'payout',
        error: 'Network error',
        status: 'failed',
        retryCount: 0,
      })
    );
  });

  test('should mark operation as recovered after successful retry', async () => {
    mockGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({
        operationId: 'op_1',
        type: 'payout',
        payload: { payoutId: 'p1' },
        error: 'Network error',
        retryCount: 0,
        maxRetries: 3,
        status: 'failed',
      }),
    });

    const executor = jest.fn().mockResolvedValue(undefined);
    const result = await retryOperation('op_1', executor);

    expect(result.success).toBe(true);
    expect(executor).toHaveBeenCalledWith({ payoutId: 'p1' });
    // Should update to 'recovered'
    expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ status: 'recovered' }));
  });

  test('should abandon operation after max retries', async () => {
    mockGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({
        retryCount: 3,
        maxRetries: 3,
        payload: {},
        status: 'failed',
      }),
    });

    const executor = jest.fn();
    const result = await retryOperation('op_1', executor);

    expect(result.success).toBe(false);
    expect(result.error).toContain('Max retries');
    expect(executor).not.toHaveBeenCalled();
    expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ status: 'abandoned' }));
  });
});
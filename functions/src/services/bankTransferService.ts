import * as admin from 'firebase-admin';

const db = admin.firestore();

// IFSC code validation (Indian Financial System Code)
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

interface BankDetails {
  accountNumber: string;
  accountHolder: string;
  ifscCode: string;
  bankName: string;
  accountType: 'savings' | 'current';
}

interface TransferResult {
  success: boolean;
  transferId: string;
  method: 'NEFT' | 'IMPS' | 'RTGS';
  error?: string;
}

export function validateIFSC(ifscCode: string): boolean {
  return IFSC_REGEX.test(ifscCode);
}

export function validateAccountNumber(accountNumber: string): boolean {
  // Indian bank account numbers are 9-18 digits
  return /^\d{9,18}$/.test(accountNumber);
}

export function determineTransferMethod(amount: number): 'NEFT' | 'IMPS' | 'RTGS' {
  if (amount >= 200000) return 'RTGS'; // 2 lakh+
  if (amount <= 50000) return 'IMPS';  // up to 50k instant
  return 'NEFT'; // default
}

export function validateBankDetails(details: BankDetails): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (!details.accountNumber || !validateAccountNumber(details.accountNumber)) {
    errors.push('Invalid account number. Must be 9-18 digits.');
  }
  if (!details.accountHolder || details.accountHolder.trim().length < 2) {
    errors.push('Account holder name is required.');
  }
  if (!details.ifscCode || !validateIFSC(details.ifscCode)) {
    errors.push('Invalid IFSC code. Must be 11 characters: 4 letters + 0 + 6 alphanumeric.');
  }
  if (!details.bankName || details.bankName.trim().length < 2) {
    errors.push('Bank name is required.');
  }
  if (!['savings', 'current'].includes(details.accountType)) {
    errors.push('Account type must be "savings" or "current".');
  }
  
  return { valid: errors.length === 0, errors };
}

export async function initiateBankTransfer(
  payoutId: string,
  tutorId: string,
  amount: number,
  bankDetails: BankDetails
): Promise<TransferResult> {
  // Validate bank details first
  const validation = validateBankDetails(bankDetails);
  if (!validation.valid) {
    return {
      success: false,
      transferId: '',
      method: 'NEFT',
      error: validation.errors.join('; ')
    };
  }

  const method = determineTransferMethod(amount);
  const transferId = `TXF_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

  // Record transfer in Firestore
  await db.collection('bankTransfers').doc(transferId).set({
    transferId,
    payoutId,
    tutorId,
    amount,
    currency: 'INR',
    method,
    bankDetails: {
      accountNumber: bankDetails.accountNumber.slice(-4).padStart(bankDetails.accountNumber.length, '*'),
      accountHolder: bankDetails.accountHolder,
      ifscCode: bankDetails.ifscCode,
      bankName: bankDetails.bankName,
      accountType: bankDetails.accountType,
    },
    status: 'initiated',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { success: true, transferId, method };
}

export async function getTransferDetails(transferId: string): Promise<TransferResult & { status: string } | null> {
  const doc = await db.collection('bankTransfers').doc(transferId).get();
  if (!doc.exists) return null;
  const data = doc.data()!;
  return {
    success: true,
    transferId: data.transferId,
    method: data.method,
    status: data.status,
  };
}

export interface BankAccount {
    iban: string;
    accountHolder: string;
    bankName: string;
    country: string;
    currency: string;
    verificationStatus: 'pending' | 'verified' | 'failed';
    verifiedAt?: string;
    verificationFailureReason?: string;
}

export interface TutorPaymentDetails {
    bankAccount?: BankAccount;
    commissionRate: number;          // e.g., 20 (percentage)
    taxRate?: number;               // e.g., 5 (VAT/Tax percentage)
    minimumPayoutAmount: number;    // e.g., 100 (don't payout if less)
    payoutFrequency: 'manual' | 'weekly' | 'monthly';
    autoPayoutEnabled: boolean;
    totalEarnings: number;          // Cumulative earnings
    totalPaidOut: number;           // Total amount transferred
    pendingBalance: number;         // Ready to pay out
    lastPayoutDate?: string;
    lastPayoutAmount?: number;
}

export interface User {
    id: string;
    phoneNumber: string;
    role: 'student' | 'tutor' | 'admin';
    name?: string;
    email?: string;
    createdAt: string;
    walletBalance: number;
    isVerified?: boolean;
    paymentDetails?: TutorPaymentDetails;
    kycStatus?: 'pending' | 'verified' | 'rejected';
    kycVerifiedAt?: string;
    taxId?: string;
    businessType?: 'individual' | 'company';
}

export interface PaymentTransaction {
    id: string;
    bookingId: string;
    studentId: string;
    tutorId: string;
    amount: number;
    currency: string;
    paymentGateway: 'stripe' | 'moyasar' | 'tap';
    paymentIntentId: string;
    paymentMethod: 'credit_card' | 'mada' | 'stc_pay';
    status: 'pending' | 'paid' | 'failed' | 'refunded';
    paidAt?: string;
    failureReason?: string;
    commission: {
        platformPercentage: number;
        platformAmount: number;
        tutorPercentage: number;
        tutorAmount: number;
        taxPercentage?: number;
        taxAmount?: number;
        netTutorAmount: number;
    };
    createdAt: string;
    updatedAt: string;
}

export interface TutorPayout {
    id: string;
    tutorId: string;
    amount: number;
    currency: string;
    iban: string;
    accountHolder: string;
    bankName: string;
    transactionIds: string[];
    numberOfTransactions: number;
    status: 'pending' | 'processing' | 'completed' | 'failed' | 'rejected';
    bankTransferId?: string;
    trackingNumber?: string;
    requestedAt: string;
    requestedBy: string;
    approvedAt?: string;
    approvedBy?: string;
    processedAt?: string;
    failureReason?: string;
    transferFee?: number;
    netPayoutAmount: number;
    createdAt: string;
    updatedAt: string;
}

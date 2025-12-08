# Tutor Payment & Commission System - Complete Implementation Plan
## December 8, 2025

---

## 📋 Executive Summary

**Requirement**: Platform collects full payment from students → Deducts platform commission → Transfers balance to tutors' bank accounts

**Solution**: Implement a 3-stage payment flow with IBAN management, commission calculation, and automated payouts.

**Timeline**: 4-5 days
**Complexity**: High (6 main components)

---

## 💰 Payment Flow Overview

### Current Flow (Student → Platform)
```
Student books session → Payment page → Pays full amount → Status: confirmed
```

### New Flow (Student → Platform → Tutor)
```
┌─────────────────────────────────────────────────────────────┐
│ STUDENT PAYMENT COLLECTION                                   │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ├─→ Amount: 200 SAR
                   │   Status: Payment Pending
                   │   (collected via Stripe/Moyasar)
                   │
┌──────────────────▼──────────────────────────────────────────┐
│ COMMISSION CALCULATION                                       │
│ - Platform Commission: 20% (40 SAR)                          │
│ - Tutor Earnings: 80% (160 SAR)                              │
│ - Taxes/Fees: Optional                                       │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ├─→ Record transaction
                   │   Create payout record
                   │   Send notifications
                   │
┌──────────────────▼──────────────────────────────────────────┐
│ PAYOUT PROCESSING                                            │
│ - Manual: Admin reviews & approves                           │
│ - Automatic: Daily/Weekly/Monthly batch transfers            │
│ - Manual: Tutor requests withdrawal                          │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ├─→ Validate IBAN
                   │   Check bank country
                   │   Prepare transfer
                   │
┌──────────────────▼──────────────────────────────────────────┐
│ BANK TRANSFER (SWIFT/ACH)                                    │
│ - To Tutor's Bank Account (IBAN)                             │
│ - Status: In Transit / Completed                             │
│ - Receipt & Tracking Number                                  │
└─────────────────────────────────────────────────────────────┘
```

---

## 📊 Database Schema Changes

### 1. Users Collection - Add Payment Fields

```typescript
{
  // ... existing fields ...
  role: 'student' | 'tutor' | 'admin';
  
  // PAYMENT DETAILS (for Tutors only)
  paymentDetails: {
    // Bank Account Information
    bankAccount: {
      iban: string;           // e.g., "SA0320000001234567890123"
      accountHolder: string;  // Full name on bank account
      bankName: string;       // "Al Rajhi Bank"
      country: string;        // "SA" (ISO country code)
      currency: string;       // "SAR" preferred
      verificationStatus: 'pending' | 'verified' | 'failed';
      verifiedAt?: timestamp;
      verificationFailureReason?: string;
    };
    
    // Commission Settings
    commissionRate: number;     // e.g., 20 (percentage)
    taxRate?: number;           // e.g., 5 (VAT/Tax percentage)
    minimumPayoutAmount: number; // e.g., 100 (don't payout if less)
    
    // Payout Preferences
    payoutFrequency: 'manual' | 'weekly' | 'monthly'; // Default: manual
    autoPayoutEnabled: boolean;  // Auto-transfer when balance >= minimum
    
    // Payment Tracking
    totalEarnings: number;       // Cumulative earnings
    totalPaidOut: number;        // Total amount transferred
    pendingBalance: number;      // Ready to pay out
    lastPayoutDate?: timestamp;
    lastPayoutAmount?: number;
  };
  
  // KYC/Compliance
  kycStatus: 'pending' | 'verified' | 'rejected';
  kycVerifiedAt?: timestamp;
  taxId?: string;              // VAT/Tax ID if applicable
  businessType: 'individual' | 'company'; // For tax purposes
}
```

### 2. Create New Collections

#### A. `paymentTransactions` Collection
```firestore
{
  id: string;
  bookingId: string;
  studentId: string;
  tutorId: string;
  
  // Payment Details
  amount: number;              // 200 SAR (full student payment)
  currency: string;            // "SAR"
  paymentGateway: 'stripe' | 'moyasar' | 'tap'; // Provider used
  paymentIntentId: string;     // Gateway transaction ID
  paymentMethod: 'credit_card' | 'mada' | 'stc_pay';
  
  // Status
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  paidAt?: timestamp;
  failureReason?: string;
  
  // Commission Breakdown
  commission: {
    platformPercentage: number;  // 20%
    platformAmount: number;      // 40 SAR
    platformAmountInCents: number; // For precise calculations
    
    tutorPercentage: number;     // 80%
    tutorAmount: number;         // 160 SAR
    tutorAmountInCents: number;
    
    taxPercentage?: number;      // If applicable
    taxAmount?: number;
    
    netTutorAmount: number;      // After tax (if applicable)
  };
  
  // Timestamps
  createdAt: timestamp;
  updatedAt: timestamp;
}
```

#### B. `tutorPayouts` Collection
```firestore
{
  id: string;
  tutorId: string;
  
  // Payout Details
  amount: number;              // Total amount to transfer
  currency: string;            // "SAR"
  
  // Bank Transfer Info
  iban: string;
  accountHolder: string;
  bankName: string;
  
  // Transaction References
  transactionIds: string[];    // Which paymentTransactions included
  numberOfTransactions: number;
  
  // Status
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'rejected';
  bankTransferId?: string;     // Bank reference number
  trackingNumber?: string;     // For follow-up
  
  // Processing
  requestedAt: timestamp;
  requestedBy: string;         // 'auto' | userId
  approvedAt?: timestamp;
  approvedBy?: string;         // admin uid
  processedAt?: timestamp;
  failureReason?: string;
  
  // Fees (if applicable)
  transferFee?: number;        // Bank transfer fees
  netPayoutAmount: number;     // amount - fees
  
  // Timestamps
  createdAt: timestamp;
  updatedAt: timestamp;
}
```

#### C. `payoutRequests` Collection
```firestore
{
  id: string;
  tutorId: string;
  
  status: 'pending' | 'approved' | 'rejected' | 'processed';
  amount: number;
  currency: string;
  
  reason?: string;             // Why requesting payout
  notes?: string;              // Admin notes
  
  createdAt: timestamp;
  reviewedAt?: timestamp;
  reviewedBy?: string;
}
```

#### D. `platformCommissions` Collection (Analytics)
```firestore
{
  id: string;
  period: 'daily' | 'weekly' | 'monthly';
  date: string; // "2025-12-08" or "2025-W49" or "2025-12"
  
  totalRevenue: number;
  totalCommission: number;
  totalPayouts: number;
  netProfit: number;
  
  transactionCount: number;
  activeStudents: number;
  activeTutors: number;
  
  breakdown: {
    byTutor: { [tutorId]: number };
    byCurrency: { [currency]: number };
  };
  
  createdAt: timestamp;
}
```

---

## 🛠️ Implementation Steps

### **PHASE 1: Backend Setup (1 day)**

#### 1.1 Update User Schema
**File**: `backend/src/models/user.ts`

```typescript
export interface TutorPaymentDetails {
  bankAccount: {
    iban: string;
    accountHolder: string;
    bankName: string;
    country: string;
    currency: string;
    verificationStatus: 'pending' | 'verified' | 'failed';
    verifiedAt?: Date;
  };
  commissionRate: number;
  taxRate?: number;
  minimumPayoutAmount: number;
  payoutFrequency: 'manual' | 'weekly' | 'monthly';
  autoPayoutEnabled: boolean;
  totalEarnings: number;
  totalPaidOut: number;
  pendingBalance: number;
}

export interface User {
  // ... existing fields ...
  paymentDetails?: TutorPaymentDetails;
  kycStatus?: 'pending' | 'verified' | 'rejected';
}
```

#### 1.2 Create Payment Service
**File**: `backend/src/services/paymentProcessing.service.ts` (NEW)

```typescript
export class PaymentProcessingService {
  /**
   * Called when student payment is confirmed
   * Creates commission breakdown and updates ledgers
   */
  async recordPaymentTransaction(
    bookingId: string,
    studentId: string,
    tutorId: string,
    amount: number,
    currency: string,
    paymentGatewayId: string
  ): Promise<string> {
    // 1. Get commission rate (configurable, default 20%)
    const commissionRate = 20;
    const tutorPercentage = 100 - commissionRate;
    
    // 2. Calculate amounts
    const platformAmount = Math.round((amount * commissionRate) / 100);
    const tutorAmount = amount - platformAmount;
    
    // 3. Create transaction record
    const transaction = {
      bookingId,
      studentId,
      tutorId,
      amount,
      currency,
      paymentGateway: 'stripe', // or moyasar, tap
      paymentIntentId: paymentGatewayId,
      status: 'paid',
      paidAt: new Date(),
      commission: {
        platformPercentage: commissionRate,
        platformAmount,
        tutorPercentage,
        tutorAmount,
        netTutorAmount: tutorAmount
      },
      createdAt: new Date()
    };
    
    // 4. Save transaction
    const docRef = await db.collection('paymentTransactions').add(transaction);
    
    // 5. Update tutor's pending balance
    const tutorRef = db.collection('users').doc(tutorId);
    await db.runTransaction(async (transaction) => {
      const tutorDoc = await transaction.get(tutorRef);
      const current = tutorDoc.data()?.paymentDetails?.pendingBalance || 0;
      
      transaction.update(tutorRef, {
        'paymentDetails.pendingBalance': current + tutorAmount,
        'paymentDetails.totalEarnings': (tutorDoc.data()?.paymentDetails?.totalEarnings || 0) + tutorAmount
      });
    });
    
    // 6. Record in analytics
    await this.updateAnalytics(currency, amount, platformAmount);
    
    return docRef.id;
  }
  
  /**
   * Create a payout request for tutor
   */
  async createPayoutRequest(
    tutorId: string,
    amount: number,
    currency: string
  ): Promise<string> {
    // Validate minimum amount
    const tutorRef = await db.collection('users').doc(tutorId).get();
    const minAmount = tutorRef.data()?.paymentDetails?.minimumPayoutAmount || 100;
    
    if (amount < minAmount) {
      throw new Error(`Minimum payout amount is ${minAmount} ${currency}`);
    }
    
    const payout = {
      tutorId,
      amount,
      currency,
      status: 'pending',
      createdAt: new Date()
    };
    
    return (await db.collection('tutorPayouts').add(payout)).id;
  }
  
  /**
   * Admin approves and processes payout
   */
  async processPayout(payoutId: string, adminId: string): Promise<void> {
    const payoutRef = db.collection('tutorPayouts').doc(payoutId);
    const payoutDoc = await payoutRef.get();
    
    if (!payoutDoc.exists) throw new Error('Payout not found');
    
    const payout = payoutDoc.data();
    const tutorId = payout.tutorId;
    const tutorRef = db.collection('users').doc(tutorId);
    
    // Transaction to ensure consistency
    await db.runTransaction(async (transaction) => {
      const tutorDoc = await transaction.get(tutorRef);
      const paymentDetails = tutorDoc.data()?.paymentDetails;
      
      // Verify sufficient balance
      if (paymentDetails.pendingBalance < payout.amount) {
        throw new Error('Insufficient pending balance');
      }
      
      // Update payout status
      transaction.update(payoutRef, {
        status: 'processing',
        approvedAt: new Date(),
        approvedBy: adminId,
        bankTransferId: this._generateBankTransferId()
      });
      
      // Deduct from pending balance
      transaction.update(tutorRef, {
        'paymentDetails.pendingBalance': paymentDetails.pendingBalance - payout.amount,
        'paymentDetails.totalPaidOut': (paymentDetails.totalPaidOut || 0) + payout.amount,
        'paymentDetails.lastPayoutDate': new Date(),
        'paymentDetails.lastPayoutAmount': payout.amount
      });
    });
    
    // Queue for actual bank transfer (async)
    await this._queueBankTransfer(payoutId);
  }
  
  /**
   * Verify IBAN validity
   */
  async verifyIBAN(iban: string, countryCode: string): Promise<boolean> {
    // Validate IBAN format
    if (!this._validateIBANFormat(iban, countryCode)) {
      return false;
    }
    
    // Optional: Call third-party IBAN validation service
    // const validated = await ibanChecking.validate(iban);
    
    return true;
  }
  
  private _validateIBANFormat(iban: string, countryCode: string): boolean {
    // IBAN format validation by country
    const ibanLengths: { [key: string]: number } = {
      'SA': 24,  // Saudi Arabia
      'AE': 23,  // UAE
      'KW': 30,  // Kuwait
      'QA': 29,  // Qatar
      'BH': 22,  // Bahrain
      'OM': 23,  // Oman
    };
    
    const expectedLength = ibanLengths[countryCode];
    if (!expectedLength) return false;
    
    // IBAN must start with country code and 2 digits
    const regex = /^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/;
    return regex.test(iban) && iban.length === expectedLength;
  }
  
  private _generateBankTransferId(): string {
    return `BT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
  
  private async _queueBankTransfer(payoutId: string): Promise<void> {
    // Send to job queue (Redis, Cloud Tasks, etc.)
    // Implementation depends on infrastructure
  }
  
  private async _updateAnalytics(
    currency: string,
    totalAmount: number,
    platformAmount: number
  ): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const analyticsRef = db.collection('platformCommissions').doc(today);
    
    await db.runTransaction(async (transaction) => {
      const doc = await transaction.get(analyticsRef);
      
      if (doc.exists) {
        transaction.update(analyticsRef, {
          totalRevenue: doc.data().totalRevenue + totalAmount,
          totalCommission: doc.data().totalCommission + platformAmount,
          transactionCount: doc.increment(1)
        });
      } else {
        transaction.set(analyticsRef, {
          period: 'daily',
          date: today,
          totalRevenue: totalAmount,
          totalCommission: platformAmount,
          totalPayouts: 0,
          netProfit: platformAmount,
          transactionCount: 1,
          createdAt: new Date()
        });
      }
    });
  }
}
```

#### 1.3 Create Bank Transfer Service
**File**: `backend/src/services/bankTransfer.service.ts` (NEW)

```typescript
export class BankTransferService {
  /**
   * Execute actual bank transfer via SWIFT/ACH
   * Integrates with: Stripe Connect, WISE, or local payment processor
   */
  async transferToTutor(
    payoutId: string,
    amount: number,
    currency: string,
    iban: string,
    accountHolder: string,
    bankName: string
  ): Promise<{ success: boolean; trackingNumber: string }> {
    try {
      // Option 1: Use Stripe Connect for automatic transfers
      // const transfer = await stripe.transfers.create({
      //   amount: Math.round(amount * 100), // cents
      //   currency: currency.toLowerCase(),
      //   destination: tutorStripeAccountId
      // });
      
      // Option 2: Use WISE API for international transfers
      // const transfer = await wise.createTransfer({
      //   targetAccount: iban,
      //   amount,
      //   currency
      // });
      
      // Option 3: For local transfers (SAR), use Moyasar/TAP
      const trackingNumber = await this._initiateLocalTransfer(
        amount,
        currency,
        iban,
        accountHolder,
        bankName
      );
      
      // Update payout status
      await db.collection('tutorPayouts').doc(payoutId).update({
        status: 'completed',
        trackingNumber,
        processedAt: new Date()
      });
      
      return { success: true, trackingNumber };
    } catch (error) {
      // Log failure
      await db.collection('tutorPayouts').doc(payoutId).update({
        status: 'failed',
        failureReason: error.message,
        processedAt: new Date()
      });
      
      throw error;
    }
  }
  
  private async _initiateLocalTransfer(
    amount: number,
    currency: string,
    iban: string,
    accountHolder: string,
    bankName: string
  ): Promise<string> {
    // Example: Using a local payment API
    // This is a placeholder - integrate with your actual payment provider
    
    const response = await fetch('https://banking-api.example.com/transfer', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.BANK_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount,
        currency,
        beneficiary: {
          iban,
          name: accountHolder,
          bankName
        },
        description: 'Talimi Tutor Payout'
      })
    });
    
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    
    return data.trackingNumber;
  }
}
```

#### 1.4 Create Admin API Endpoints
**File**: `backend/src/controllers/payment.controller.ts` (NEW)

```typescript
export class PaymentController {
  /**
   * Admin: Get pending payouts
   */
  async getPendingPayouts(req: Request, res: Response) {
    const { status = 'pending', limit = 50, offset = 0 } = req.query;
    
    const snapshot = await db.collection('tutorPayouts')
      .where('status', '==', status)
      .orderBy('createdAt', 'desc')
      .limit(parseInt(limit as string))
      .offset(parseInt(offset as string))
      .get();
    
    const payouts = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    return res.json({ payouts, total: snapshot.size });
  }
  
  /**
   * Admin: Approve payout
   */
  async approvePayout(req: Request, res: Response) {
    const { payoutId } = req.params;
    const adminId = req.user.uid;
    
    try {
      const service = new PaymentProcessingService();
      await service.processPayout(payoutId, adminId);
      
      return res.json({ success: true, message: 'Payout approved and queued for transfer' });
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
  }
  
  /**
   * Admin: Get commission analytics
   */
  async getAnalytics(req: Request, res: Response) {
    const { period = 'daily', startDate, endDate } = req.query;
    
    let query = db.collection('platformCommissions')
      .where('period', '==', period);
    
    if (startDate) {
      query = query.where('date', '>=', startDate);
    }
    if (endDate) {
      query = query.where('date', '<=', endDate);
    }
    
    const snapshot = await query.orderBy('date', 'desc').get();
    
    return res.json({
      analytics: snapshot.docs.map(doc => doc.data())
    });
  }
  
  /**
   * Tutor: Request payout
   */
  async requestPayout(req: Request, res: Response) {
    const tutorId = req.user.uid;
    const { amount } = req.body;
    
    try {
      const service = new PaymentProcessingService();
      const payoutId = await service.createPayoutRequest(tutorId, amount, 'SAR');
      
      return res.status(201).json({
        payoutId,
        message: 'Payout request submitted. An admin will review shortly.'
      });
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
  }
  
  /**
   * Tutor: Add/Update bank details
   */
  async updateBankDetails(req: Request, res: Response) {
    const tutorId = req.user.uid;
    const {
      iban,
      accountHolder,
      bankName,
      country
    } = req.body;
    
    try {
      const service = new PaymentProcessingService();
      const isValid = await service.verifyIBAN(iban, country);
      
      if (!isValid) {
        return res.status(400).json({ error: 'Invalid IBAN format' });
      }
      
      // Update user document
      await db.collection('users').doc(tutorId).update({
        'paymentDetails.bankAccount': {
          iban,
          accountHolder,
          bankName,
          country,
          currency: 'SAR',
          verificationStatus: 'verified',
          verifiedAt: new Date()
        }
      });
      
      return res.json({ success: true, message: 'Bank details updated' });
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
  }
}
```

---

### **PHASE 2: Web App Updates (1.5 days)**

#### 2.1 Create Tutor Payout Dashboard
**File**: `web/app/[locale]/tutor-payments/page.tsx` (NEW)

```tsx
'use client';

import { useEffect, useState } from 'react';
import { db, auth } from '@/lib/firebase';
import { doc, getDoc, collection, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { DollarSign, Bank, Wallet, TrendingUp, AlertCircle, CheckCircle } from 'lucide-react';

export default function TutorPaymentsPage() {
  const [paymentDetails, setPaymentDetails] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [bankDetailsModal, setBankDetailsModal] = useState(false);
  const [payoutRequestModal, setPayoutRequestModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  
  // Form states
  const [iban, setIban] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [bankName, setBankName] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push('/login');
        return;
      }
      
      setUser(currentUser);
      
      // Fetch tutor's payment details
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (userDoc.exists()) {
        setPaymentDetails(userDoc.data()?.paymentDetails);
      }
      
      // Fetch transactions
      const q = query(
        collection(db, 'paymentTransactions'),
        where('tutorId', '==', currentUser.uid)
      );
      const snapshot = await getDocs(q);
      setTransactions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
      setLoading(false);
    });
    
    return () => unsubscribe();
  }, []);

  const handleUpdateBankDetails = async () => {
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        'paymentDetails.bankAccount': {
          iban,
          accountHolder,
          bankName,
          country: 'SA',
          currency: 'SAR',
          verificationStatus: 'verified'
        }
      });
      
      alert('Bank details updated successfully!');
      setBankDetailsModal(false);
    } catch (error) {
      alert('Error updating bank details: ' + error.message);
    }
  };

  const handleRequestPayout = async () => {
    try {
      const response = await fetch('/api/tutor/request-payout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: parseFloat(payoutAmount) })
      });
      
      const data = await response.json();
      alert('Payout request submitted!');
      setPayoutRequestModal(false);
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading...</div>;

  const pendingBalance = paymentDetails?.pendingBalance || 0;
  const totalEarnings = paymentDetails?.totalEarnings || 0;
  const totalPaidOut = paymentDetails?.totalPaidOut || 0;

  return (
    <main className="min-h-screen bg-slate-50">
      <nav className="w-full py-6 px-8 bg-white border-b border-slate-100">
        <h1 className="text-2xl font-bold text-primary">Earnings & Payouts</h1>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-12 md:px-8">
        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <DollarSign className="w-5 h-5 text-primary" />
              <span className="text-sm font-medium text-slate-500">Total Earnings</span>
            </div>
            <div className="text-3xl font-bold text-slate-900">{totalEarnings.toFixed(2)} SAR</div>
          </div>
          
          <div className="bg-white rounded-xl p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <Wallet className="w-5 h-5 text-orange-500" />
              <span className="text-sm font-medium text-slate-500">Pending Balance</span>
            </div>
            <div className="text-3xl font-bold text-orange-600">{pendingBalance.toFixed(2)} SAR</div>
          </div>
          
          <div className="bg-white rounded-xl p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span className="text-sm font-medium text-slate-500">Total Paid Out</span>
            </div>
            <div className="text-3xl font-bold text-green-600">{totalPaidOut.toFixed(2)} SAR</div>
          </div>
          
          <div className="bg-white rounded-xl p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="w-5 h-5 text-blue-500" />
              <span className="text-sm font-medium text-slate-500">Commission Rate</span>
            </div>
            <div className="text-3xl font-bold text-blue-600">
              {(100 - (paymentDetails?.commissionRate || 20))}%
            </div>
          </div>
        </div>

        {/* Bank Account Status */}
        <div className="bg-white rounded-xl p-8 border border-slate-100 shadow-sm mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Bank className="w-5 h-5 text-primary" />
              Bank Account Details
            </h2>
            <button
              onClick={() => setBankDetailsModal(true)}
              className="px-4 py-2 bg-primary text-white font-medium rounded-lg hover:bg-primary-dark transition"
            >
              {paymentDetails?.bankAccount?.iban ? 'Update' : 'Add'} Bank Details
            </button>
          </div>

          {paymentDetails?.bankAccount?.iban ? (
            <div className="bg-slate-50 rounded-lg p-6 border border-slate-100">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-slate-500 mb-1">IBAN</p>
                  <p className="font-mono font-bold text-slate-900">{paymentDetails.bankAccount.iban}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 mb-1">Account Holder</p>
                  <p className="font-bold text-slate-900">{paymentDetails.bankAccount.accountHolder}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 mb-1">Bank Name</p>
                  <p className="font-bold text-slate-900">{paymentDetails.bankAccount.bankName}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 mb-1">Verification Status</p>
                  <p className="font-bold text-green-600">✓ Verified</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <p className="text-yellow-800">Add your bank details to receive payouts</p>
            </div>
          )}
        </div>

        {/* Request Payout */}
        {pendingBalance > 0 && (
          <div className="mb-8">
            <button
              onClick={() => setPayoutRequestModal(true)}
              className="w-full md:w-auto px-6 py-3 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600 transition shadow-lg shadow-green-500/20"
            >
              Request Payout: {pendingBalance.toFixed(2)} SAR
            </button>
          </div>
        )}

        {/* Transaction History */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-8 border-b border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">Transaction History</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-600">Date</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-600">Amount</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-600">Your Earnings</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-600">Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(tx => (
                  <tr key={tx.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-6 py-4">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-900">
                      {tx.amount} {tx.currency}
                    </td>
                    <td className="px-6 py-4 font-bold text-green-600">
                      {tx.commission.netTutorAmount} {tx.currency}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-green-50 text-green-600 text-xs font-bold rounded-full">
                        {tx.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bank Details Modal */}
      {bankDetailsModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-8">
            <h3 className="text-xl font-bold text-slate-900 mb-6">Bank Account Details</h3>
            
            <input
              type="text"
              placeholder="IBAN (e.g., SA0320000...)"
              value={iban}
              onChange={(e) => setIban(e.target.value)}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg mb-4"
            />
            
            <input
              type="text"
              placeholder="Account Holder Name"
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value)}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg mb-4"
            />
            
            <input
              type="text"
              placeholder="Bank Name"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg mb-6"
            />
            
            <div className="flex gap-4">
              <button
                onClick={() => setBankDetailsModal(false)}
                className="flex-1 px-4 py-2 border border-slate-200 text-slate-900 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateBankDetails}
                className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payout Request Modal */}
      {payoutRequestModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-8">
            <h3 className="text-xl font-bold text-slate-900 mb-4">Request Payout</h3>
            <p className="text-slate-600 mb-6">Available: {pendingBalance.toFixed(2)} SAR</p>
            
            <input
              type="number"
              placeholder="Amount (SAR)"
              value={payoutAmount}
              onChange={(e) => setPayoutAmount(e.target.value)}
              max={pendingBalance}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg mb-6"
            />
            
            <div className="flex gap-4">
              <button
                onClick={() => setPayoutRequestModal(false)}
                className="flex-1 px-4 py-2 border border-slate-200 text-slate-900 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleRequestPayout}
                className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
              >
                Request
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
```

#### 2.2 Create Admin Payout Management Panel
**File**: `web/app/[locale]/admin/payouts/page.tsx` (NEW)

Similar to verification panel, with:
- List of pending payouts
- Approve/reject buttons
- Bank transfer tracking
- Commission analytics
- Export reports

---

### **PHASE 3: Mobile App Updates (1 day)**

#### 3.1 Add Payment Details Screen (Mobile)
**File**: `mobile/lib/features/home/presentation/payment_details_screen.dart` (NEW)

- Bank account entry form
- IBAN validation
- Save to Firestore

#### 3.2 Add Earnings Dashboard (Mobile)
**File**: `mobile/lib/features/home/presentation/earnings_screen.dart` (NEW)

- Display earnings
- Show pending balance
- Request payout button
- Transaction history

---

### **PHASE 4: Payment Flow Updates (1 day)**

#### 4.1 Update Payment Webhook Handler
**File**: `backend/src/controllers/payment.controller.ts`

```typescript
async handlePaymentSuccess(bookingId: string, amount: number) {
  // 1. Get booking details
  const booking = await db.collection('bookings').doc(bookingId).get();
  
  // 2. Record transaction with commission breakdown
  const paymentService = new PaymentProcessingService();
  const transactionId = await paymentService.recordPaymentTransaction(
    bookingId,
    booking.data().studentId,
    booking.data().tutorId,
    amount,
    'SAR',
    paymentIntentId
  );
  
  // 3. Update booking status
  await db.collection('bookings').doc(bookingId).update({
    status: 'confirmed',
    paymentTransactionId: transactionId,
    paidAt: new Date()
  });
  
  // 4. Send notifications to tutor
  await emailService.sendEarningsNotification(
    tutorId,
    amount,
    commission
  );
}
```

---

## 💳 Configuration Settings

### Default Commission Structure
```typescript
// In admin settings or env variables

export const COMMISSION_CONFIG = {
  // Platform commission percentage
  platformCommission: 20, // 20%
  tutorPercentage: 80,     // 80%
  
  // Regional tax rates
  taxRates: {
    'SA': 0,    // Saudi Arabia (VAT already in price)
    'AE': 5,    // UAE VAT
    'KW': 0,    // Kuwait
  },
  
  // Minimum payout thresholds
  minimumPayoutAmount: {
    'SAR': 100,
    'AED': 100,
    'USD': 20
  },
  
  // Payout frequencies
  payoutSchedule: {
    'manual': null,        // On demand
    'weekly': 'friday',    // Every Friday
    'monthly': 'last_day'  // Last day of month
  },
  
  // Bank transfer fees
  bankTransferFees: {
    'local': 0,      // Same bank: free
    'domestic': 5,   // Within country: 5 SAR
    'international': 25 // International: 25 SAR
  }
};
```

---

## 📧 Email Notifications

### Tutor Notifications
1. **Earnings Credit** - "You earned 160 SAR from a session"
2. **Payout Approved** - "Your 500 SAR payout has been queued"
3. **Payout Completed** - "Transfer of 500 SAR completed. Tracking: BT-..."
4. **Payout Failed** - "Your payout could not be processed. Please update your bank details."

### Admin Notifications
1. **New Payout Request** - "Tutor X requested 1000 SAR payout"
2. **Commission Report** - Daily/weekly commission summaries

---

## 🔐 Security Considerations

1. **IBAN Validation**
   - Format validation by country
   - Optional integration with IBAN validation services

2. **Bank Account Verification**
   - Micro-deposit verification (optional)
   - Encrypted storage of IBAN

3. **Payout Authorization**
   - Admin approval required
   - Audit trail of all approvals
   - Rate limiting on manual payouts

4. **Fraud Prevention**
   - Flag unusual payout patterns
   - Velocity checks (max payout amount)
   - Multiple admin approval for large amounts

---

## 📊 Reporting & Analytics

**Admin Dashboard Shows**:
- Total revenue collected
- Commission earned
- Pending payouts
- Completed transfers
- Failed transfers
- Tutor earnings breakdown
- Payout frequency analysis

---

## ⏰ Implementation Timeline

```
Day 1: Backend setup (services, models, APIs)
Day 2: Web app (payments page, admin panel)
Day 3: Mobile app updates
Day 4: Integration & testing
Day 5: Deployment & monitoring
```

---

## ✅ Testing Checklist

- [ ] IBAN validation works for all supported countries
- [ ] Commission calculation is accurate
- [ ] Tutor balance updates correctly
- [ ] Payout requests create records
- [ ] Admin can approve/reject payouts
- [ ] Bank transfer initiation works
- [ ] Email notifications sent correctly
- [ ] Analytics data recorded
- [ ] Refunds update tutor balance
- [ ] Concurrent payments handled safely

---

## 🚀 Launch Checklist

- [ ] Database indexes created
- [ ] Security rules deployed
- [ ] Payment service integrated
- [ ] Bank transfer provider configured
- [ ] Email templates tested
- [ ] Admin training completed
- [ ] Tutor communication sent
- [ ] Soft launch with test transfers
- [ ] Monitoring alerts set up
- [ ] Support documentation ready

---

**Plan Created**: December 8, 2025
**Complexity**: High
**Team Size**: 2-3 developers
**Est. Cost**: +$50-100/month (payment processor fees)

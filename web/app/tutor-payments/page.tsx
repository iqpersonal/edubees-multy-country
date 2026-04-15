'use client';

import { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, CreditCard, Send, History, AlertCircle, CheckCircle, Clock, X } from 'lucide-react';
import Link from 'next/link';
import { db, auth } from '@/lib/firebase';
import { doc, collection, query, where, getDocs, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

interface PaymentDetails {
  totalEarnings: number;
  totalPaidOut: number;
  pendingBalance: number;
  commissionRate: number;
  bankAccount?: {
    accountNumber: string;
    accountHolder: string;
    bankName: string;
    ifscCode: string;
    branch?: string;
    accountType: string;
    country: string;
    currency: string;
    verificationStatus: string;
  };
  lastPayoutDate?: string;
  lastPayoutAmount?: number;
}

interface PaymentTransaction {
  id: string;
  amount: number;
  currency: string;
  status: string;
  commission: {
    platformPercentage: number;
    platformAmount: number;
    tutorPercentage: number;
    tutorAmount: number;
    netTutorAmount: number;
  };
  createdAt: string;
}

interface TutorPayout {
  id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'completed' | 'rejected' | 'failed';
  requestedAt: string;
  approvedAt?: string;
  processedAt?: string;
  bankTransferId?: string;
  trackingNumber?: string;
  failureReason?: string;
}

export default function TutorPaymentsPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('Tutor');
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [payouts, setPayouts] = useState<TutorPayout[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'payouts'>('overview');
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [showBankModal, setShowBankModal] = useState(false);
  const [bankDetails, setBankDetails] = useState({
    accountNumber: '',
    confirmAccountNumber: '',
    accountHolder: '',
    bankName: '',
    ifscCode: '',
    branch: '',
    accountType: 'savings',
    country: 'IN',
    currency: 'INR'
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load user data
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserId(user.uid);
        await Promise.all([
          loadPaymentDetails(user.uid),
          loadTransactions(user.uid),
          loadPayouts(user.uid),
          loadProfile(user.uid)
        ]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const loadProfile = async (uid: string) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        if (data.name) setUserName(data.name.split(' ')[0]);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const loadPaymentDetails = async (uid: string) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        if (data.paymentDetails) {
          setPaymentDetails(data.paymentDetails);
          // Pre-fill bank details if exists
          if (data.paymentDetails.bankAccount) {
            setBankDetails(data.paymentDetails.bankAccount);
          }
        }
      }
    } catch (error) {
      console.error('Error loading payment details:', error);
      setMessage({ type: 'error', text: 'Failed to load payment details' });
    }
  };

  const loadTransactions = async (uid: string) => {
    try {
      const q = query(
        collection(db, 'paymentTransactions'),
        where('tutorId', '==', uid)
      );
      const snapshot = await getDocs(q);
      const txns = snapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        } as PaymentTransaction))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 10); // Last 10 transactions
      setTransactions(txns);
    } catch (error) {
      console.error('Error loading transactions:', error);
    }
  };

  const loadPayouts = async (uid: string) => {
    try {
      const q = query(
        collection(db, 'tutorPayouts'),
        where('tutorId', '==', uid)
      );
      const snapshot = await getDocs(q);
      const payoutList = snapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        } as TutorPayout))
        .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
      setPayouts(payoutList);
    } catch (error) {
      console.error('Error loading payouts:', error);
    }
  };

  const handleRequestPayout = async () => {
    if (!payoutAmount || !userId) {
      setMessage({ type: 'error', text: 'Please enter amount' });
      return;
    }

    const amount = parseFloat(payoutAmount);
    if (amount <= 0) {
      setMessage({ type: 'error', text: 'Amount must be greater than 0' });
      return;
    }

    if (!paymentDetails || amount > paymentDetails.pendingBalance) {
      setMessage({ type: 'error', text: 'Insufficient balance' });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/v1/payments/tutor/request-payout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await auth.currentUser?.getIdToken()}`
        },
        body: JSON.stringify({
          amount,
          currency: paymentDetails.bankAccount?.currency || 'INR'
        })
      });

      if (!response.ok) {
        throw new Error('Failed to request payout');
      }

      setMessage({ type: 'success', text: 'Payout request submitted!' });
      setPayoutAmount('');
      setShowPayoutModal(false);
      await loadPayouts(userId);
      await loadPaymentDetails(userId);
    } catch (error) {
      console.error('Error requesting payout:', error);
      setMessage({ type: 'error', text: 'Failed to request payout' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateBankDetails = async () => {
    if (!bankDetails.accountNumber || !bankDetails.accountHolder || !bankDetails.ifscCode || !bankDetails.bankName) {
      setMessage({ type: 'error', text: 'Please fill in all required fields' });
      return;
    }
    if (bankDetails.accountNumber !== bankDetails.confirmAccountNumber) {
      setMessage({ type: 'error', text: 'Account numbers do not match' });
      return;
    }
    const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
    if (!ifscRegex.test(bankDetails.ifscCode.toUpperCase())) {
      setMessage({ type: 'error', text: 'Invalid IFSC code format (e.g., SBIN0001234)' });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/v1/payments/tutor/bank-details', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await auth.currentUser?.getIdToken()}`
        },
        body: JSON.stringify(bankDetails)
      });

      if (!response.ok) {
        throw new Error('Failed to update bank details');
      }

      setMessage({ type: 'success', text: 'Bank details updated successfully!' });
      setShowBankModal(false);
      await loadPaymentDetails(userId!);
    } catch (error) {
      console.error('Error updating bank details:', error);
      setMessage({ type: 'error', text: 'Failed to update bank details' });
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (amount: number, currency = 'INR') => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getPayoutStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'processing':
        return <Clock className="w-4 h-4 text-blue-500" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'rejected':
      case 'failed':
        return <X className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getPayoutStatusBg = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-50 text-yellow-900';
      case 'processing':
        return 'bg-blue-50 text-blue-900';
      case 'completed':
        return 'bg-green-50 text-green-900';
      case 'rejected':
      case 'failed':
        return 'bg-red-50 text-red-900';
      default:
        return 'bg-gray-50 text-gray-900';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse space-y-8">
            <div className="h-12 bg-gray-200 rounded w-48"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Payments & Earnings
          </h1>
          <p className="text-gray-600">
            Manage your earnings, bank details, and payouts
          </p>
        </div>

        {/* Message Alert */}
        {message && (
          <div className={`mb-6 p-4 rounded-lg flex items-start gap-3 ${
            message.type === 'success' 
              ? 'bg-green-50 text-green-900 border border-green-200' 
              : 'bg-red-50 text-red-900 border border-red-200'
          }`}>
            {message.type === 'success' ? (
              <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-medium">{message.text}</p>
              {message.type === 'success' && (
                <p className="text-sm opacity-90 mt-1">Check your payout status below</p>
              )}
            </div>
          </div>
        )}

        {/* Stats Cards */}
        {paymentDetails && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Total Earnings */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-gray-600 text-sm font-medium">Total Earnings</h3>
                <TrendingUp className="w-5 h-5 text-green-500" />
              </div>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(paymentDetails.totalEarnings, paymentDetails.bankAccount?.currency || 'INR')}
              </p>
              <p className="text-xs text-gray-500 mt-2">Commission: {paymentDetails.commissionRate}%</p>
            </div>

            {/* Pending Balance */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-gray-600 text-sm font-medium">Pending Balance</h3>
                <DollarSign className="w-5 h-5 text-blue-500" />
              </div>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(paymentDetails.pendingBalance, paymentDetails.bankAccount?.currency || 'INR')}
              </p>
              {paymentDetails.pendingBalance >= 100 && (
                <button
                  onClick={() => setShowPayoutModal(true)}
                  className="mt-3 w-full bg-blue-500 hover:bg-blue-600 text-white py-2 rounded-lg text-sm font-medium transition"
                >
                  Request Payout
                </button>
              )}
              {paymentDetails.pendingBalance < 100 && (
                <p className="text-xs text-red-600 mt-2">Minimum 500 INR required for payout</p>
              )}
            </div>

            {/* Paid Out */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-gray-600 text-sm font-medium">Total Paid Out</h3>
                <CreditCard className="w-5 h-5 text-purple-500" />
              </div>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(paymentDetails.totalPaidOut, paymentDetails.bankAccount?.currency || 'INR')}
              </p>
              {paymentDetails.lastPayoutDate && (
                <p className="text-xs text-gray-500 mt-2">
                  Last: {formatDate(paymentDetails.lastPayoutDate)}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Bank Details Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Bank Details</h2>
            <button
              onClick={() => setShowBankModal(true)}
              className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition"
            >
              {paymentDetails?.bankAccount ? 'Update' : 'Add'} Bank Account
            </button>
          </div>

          {paymentDetails?.bankAccount ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Account Holder</p>
                <p className="font-bold">{paymentDetails.bankAccount.accountHolder}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Account Number</p>
                <p className="font-mono text-sm font-bold">{"*".repeat(Math.max(0, paymentDetails.bankAccount.accountNumber.length - 4)) + paymentDetails.bankAccount.accountNumber.slice(-4)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Bank Name</p>
                <p className="font-bold">{paymentDetails.bankAccount.bankName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">IFSC Code</p>
                <p className="font-mono text-sm font-bold">{paymentDetails.bankAccount.ifscCode}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Account Type</p>
                <p className="font-bold capitalize">{paymentDetails.bankAccount.accountType || "Savings"}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <p className={`font-bold ${paymentDetails.bankAccount.verificationStatus === "verified" ? "text-green-600" : "text-yellow-600"}`}>
                  {paymentDetails.bankAccount.verificationStatus === "verified" ? "✓ Verified" : "Pending Verification"}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 bg-gray-50 rounded-lg">
              <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">No bank account added yet</p>
              <p className="text-sm text-gray-500">Add your account number to request payouts</p>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="border-b border-gray-200">
            <div className="flex">
              {[
                { id: 'overview', label: 'Overview', icon: TrendingUp },
                { id: 'history', label: 'Transaction History', icon: History },
                { id: 'payouts', label: 'Payout Requests', icon: Send }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 py-4 px-4 font-medium border-b-2 transition flex items-center justify-center gap-2 ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 bg-blue-50'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-900">
                    <strong>How it works:</strong> When students book you for sessions, 80% of the payment goes to you, 20% goes to EduBees. You can request a payout anytime your pending balance reaches 500 INR.
                  </p>
                </div>
              </div>
            )}

            {/* Transaction History Tab */}
            {activeTab === 'history' && (
              <div>
                {transactions.length > 0 ? (
                  <div className="space-y-3">
                    {transactions.map(txn => (
                      <div key={txn.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">
                              {formatCurrency(txn.commission.tutorAmount, txn.currency)}
                            </p>
                            <p className="text-sm text-gray-600">
                              {formatDate(txn.createdAt)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-600">Commission Deducted</p>
                            <p className="font-medium text-red-600">
                              -{formatCurrency(txn.commission.platformAmount, txn.currency)}
                            </p>
                          </div>
                        </div>
                        <div className="mt-2 pt-2 border-t border-gray-200">
                          <p className="text-xs text-gray-500">
                            Payment ID: <span className="font-mono">{txn.id.substring(0, 20)}...</span>
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <History className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No transactions yet</p>
                  </div>
                )}
              </div>
            )}

            {/* Payouts Tab */}
            {activeTab === 'payouts' && (
              <div>
                {payouts.length > 0 ? (
                  <div className="space-y-3">
                    {payouts.map(payout => (
                      <div key={payout.id} className={`border border-gray-200 rounded-lg p-4 ${getPayoutStatusBg(payout.status)}`}>
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3 flex-1">
                            {getPayoutStatusIcon(payout.status)}
                            <div>
                              <p className="font-bold text-lg">
                                {formatCurrency(payout.amount, payout.currency)}
                              </p>
                              <p className="text-sm opacity-75">
                                Requested {formatDate(payout.requestedAt)}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getPayoutStatusBg(payout.status)}`}>
                              {payout.status.charAt(0) + payout.status.slice(1)}
                            </span>
                            {payout.trackingNumber && (
                              <p className="text-xs font-mono mt-1">{payout.trackingNumber}</p>
                            )}
                          </div>
                        </div>
                        {payout.failureReason && (
                          <p className="text-xs mt-2 opacity-75">
                            Reason: {payout.failureReason}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Send className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No payout requests yet</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Payout Modal */}
      {showPayoutModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Request Payout</h3>
              <button
                onClick={() => setShowPayoutModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Pending Balance
                </label>
                <p className="text-2xl font-bold text-blue-600">
                  {formatCurrency(paymentDetails?.pendingBalance || 0, paymentDetails?.bankAccount?.currency || 'INR')}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount to Withdraw
                </label>
                <input
                  type="number"
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="100"
                  step="1"
                />
                <p className="text-xs text-gray-500 mt-1">Minimum: 500 INR</p>
              </div>

              {paymentDetails?.bankAccount?.verificationStatus === 'verified' && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-sm text-green-900">
                    <strong>Bank Account:</strong> {paymentDetails.bankAccount.accountHolder}
                  </p>
                  <p className="text-xs text-green-800 mt-1">
                    accountNumber: {paymentDetails.bankAccount.accountNumber}
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowPayoutModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition disabled:opacity-50"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                onClick={handleRequestPayout}
                className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition disabled:opacity-50"
                disabled={submitting || !payoutAmount}
              >
                {submitting ? 'Submitting...' : 'Request Payout'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bank Details Modal */}
      {showBankModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Bank Account Details</h3>
              <button
                onClick={() => setShowBankModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Account Holder Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={bankDetails.accountHolder}
                  onChange={(e) => setBankDetails({...bankDetails, accountHolder: e.target.value})}
                  placeholder="Name as per bank records"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Account Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={bankDetails.accountNumber}
                  onChange={(e) => setBankDetails({...bankDetails, accountNumber: e.target.value.replace(/\D/g, "")})}
                  placeholder="Enter account number"
                  maxLength={18}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm Account Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={bankDetails.confirmAccountNumber}
                  onChange={(e) => setBankDetails({...bankDetails, confirmAccountNumber: e.target.value.replace(/\D/g, "")})}
                  placeholder="Re-enter account number"
                  maxLength={18}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                />
                {bankDetails.confirmAccountNumber && bankDetails.accountNumber !== bankDetails.confirmAccountNumber && (
                  <p className="text-xs text-red-500 mt-1">Account numbers do not match</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  IFSC Code <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={bankDetails.ifscCode}
                  onChange={(e) => setBankDetails({...bankDetails, ifscCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")})}
                  placeholder="e.g., SBIN0001234"
                  maxLength={11}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm uppercase"
                />
                <p className="text-xs text-gray-500 mt-1">11-character Indian bank code found on cheque book</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bank Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={bankDetails.bankName}
                  onChange={(e) => setBankDetails({...bankDetails, bankName: e.target.value})}
                  placeholder="e.g., State Bank of India"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Branch Name
                </label>
                <input
                  type="text"
                  value={bankDetails.branch}
                  onChange={(e) => setBankDetails({...bankDetails, branch: e.target.value})}
                  placeholder="e.g., Connaught Place, New Delhi"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Account Type <span className="text-red-500">*</span>
                </label>
                <select
                  value={bankDetails.accountType}
                  onChange={(e) => setBankDetails({...bankDetails, accountType: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="savings">Savings Account</option>
                  <option value="current">Current Account</option>
                </select>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <p className="text-xs text-amber-900">
                  <strong>Important:</strong> Please ensure all details match your bank passbook or cheque book. Incorrect details will cause payout failures and delays.
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowBankModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition disabled:opacity-50"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateBankDetails}
                className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition disabled:opacity-50"
                disabled={submitting}
              >
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

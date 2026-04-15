'use client';

import { useState, useEffect } from 'react';
import { Check, X, Clock, CheckCircle, TrendingUp, Users, DollarSign, AlertCircle } from 'lucide-react';
import { db, auth } from '@/lib/firebase';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

interface TutorPayout {
  id: string;
  tutorId: string;
  tutorName?: string;
  tutorEmail?: string;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'completed' | 'rejected' | 'failed';
  iban?: string;
  accountHolder?: string;
  bankName?: string;
  requestedAt: string;
  approvedAt?: string;
  processedAt?: string;
  bankTransferId?: string;
  trackingNumber?: string;
  failureReason?: string;
  rejectionReason?: string;
}

interface Analytics {
  totalPending: number;
  totalProcessing: number;
  totalCompleted: number;
  totalRejected: number;
  totalAmount: number;
  avgAmount: number;
}

export default function AdminPayoutsPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [payouts, setPayouts] = useState<TutorPayout[]>([]);
  const [filteredPayouts, setFilteredPayouts] = useState<TutorPayout[]>([]);
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('pending');
  const [selectedPayout, setSelectedPayout] = useState<TutorPayout | null>(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'complete'>('approve');
  const [actionReason, setActionReason] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Check admin access
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserId(user.uid);
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const roles = userDoc.data().role;
          const hasAdminRole = Array.isArray(roles) 
            ? roles.includes('admin') || roles.includes('super-admin')
            : roles === 'admin' || roles === 'super-admin';
          
          if (hasAdminRole) {
            setIsAdmin(true);
            await Promise.all([
              loadPayouts(),
              loadAnalytics()
            ]);
          }
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Update filtered payouts when filter changes
  useEffect(() => {
    if (filterStatus === 'all') {
      setFilteredPayouts(payouts);
    } else {
      setFilteredPayouts(payouts.filter(p => p.status === filterStatus));
    }
  }, [filterStatus, payouts]);

  const loadPayouts = async () => {
    try {
      const q = query(
        collection(db, 'tutorPayouts')
      );
      const snapshot = await getDocs(q);
      const payoutList = await Promise.all(
        snapshot.docs.map(async (payoutDoc) => {
          const data = payoutDoc.data() as TutorPayout;
          // Get tutor info
          const tutorDoc = await getDoc(doc(db, 'users', data.tutorId));
          if (tutorDoc.exists()) {
            data.tutorName = tutorDoc.data().name;
            data.tutorEmail = tutorDoc.data().email;
          }
          return {
            ...data,
            id: payoutDoc.id
          };
        })
      );
      
      const sorted = payoutList.sort((a, b) => 
        new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()
      );
      setPayouts(sorted);
    } catch (error) {
      console.error('Error loading payouts:', error);
      setMessage({ type: 'error', text: 'Failed to load payouts' });
    }
  };

  const loadAnalytics = async () => {
    try {
      const q = query(collection(db, 'tutorPayouts'));
      const snapshot = await getDocs(q);
      
      let stats = {
        totalPending: 0,
        totalProcessing: 0,
        totalCompleted: 0,
        totalRejected: 0,
        totalAmount: 0,
        avgAmount: 0
      };

      let totalAmount = 0;
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        const amount = data.amount || 0;
        totalAmount += amount;

        switch (data.status) {
          case 'pending':
            stats.totalPending += amount;
            break;
          case 'processing':
            stats.totalProcessing += amount;
            break;
          case 'completed':
            stats.totalCompleted += amount;
            break;
          case 'rejected':
          case 'failed':
            stats.totalRejected += amount;
            break;
        }
      });

      stats.totalAmount = totalAmount;
      stats.avgAmount = snapshot.size > 0 ? totalAmount / snapshot.size : 0;
      
      setAnalytics(stats);
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  const handleAction = async () => {
    if (!selectedPayout || !userId) return;

    setSubmitting(true);
    try {
      const endpoint = 
        actionType === 'approve' ? 'approve' :
        actionType === 'reject' ? 'reject' : 'complete';

      const body: any = { adminId: userId };
      
      if (actionType === 'reject') {
        body.rejectionReason = actionReason;
      } else if (actionType === 'complete') {
        body.trackingNumber = trackingNumber;
      }

      const response = await fetch(
        `/api/v1/payments/admin/payouts/${selectedPayout.id}/${endpoint}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${await auth.currentUser?.getIdToken()}`
          },
          body: JSON.stringify(body)
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to ${actionType} payout`);
      }

      setMessage({ 
        type: 'success', 
        text: `Payout ${actionType}d successfully!` 
      });
      
      setShowActionModal(false);
      setActionReason('');
      setTrackingNumber('');
      setSelectedPayout(null);
      
      await loadPayouts();
      await loadAnalytics();
    } catch (error) {
      console.error('Error processing action:', error);
      setMessage({ type: 'error', text: `Failed to ${actionType} payout` });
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
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBg = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-50 text-yellow-900 border-yellow-200';
      case 'processing':
        return 'bg-blue-50 text-blue-900 border-blue-200';
      case 'completed':
        return 'bg-green-50 text-green-900 border-green-200';
      case 'rejected':
      case 'failed':
        return 'bg-red-50 text-red-900 border-red-200';
      default:
        return 'bg-gray-50 text-gray-900 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4" />;
      case 'processing':
        return <Clock className="w-4 h-4" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4" />;
      case 'rejected':
      case 'failed':
        return <X className="w-4 h-4" />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-8">
            <div className="h-12 bg-gray-700 rounded w-48"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 p-4 md:p-8 flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-8 max-w-md text-center">
          <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-red-900 mb-2">Access Denied</h2>
          <p className="text-red-800">
            You don't have permission to access this page. Admin access required.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            Payout Management
          </h1>
          <p className="text-gray-400">
            Manage tutor payouts and track transfer status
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
            <p className="font-medium">{message.text}</p>
          </div>
        )}

        {/* Analytics */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-br from-yellow-600 to-yellow-700 rounded-lg shadow-lg p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium opacity-90">Pending</h3>
                <Clock className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold">{formatCurrency(analytics.totalPending)}</p>
              <p className="text-xs opacity-75 mt-1">Awaiting Approval</p>
            </div>

            <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg shadow-lg p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium opacity-90">Processing</h3>
                <TrendingUp className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold">{formatCurrency(analytics.totalProcessing)}</p>
              <p className="text-xs opacity-75 mt-1">In Transit</p>
            </div>

            <div className="bg-gradient-to-br from-green-600 to-green-700 rounded-lg shadow-lg p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium opacity-90">Completed</h3>
                <CheckCircle className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold">{formatCurrency(analytics.totalCompleted)}</p>
              <p className="text-xs opacity-75 mt-1">Successfully Transferred</p>
            </div>

            <div className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-lg shadow-lg p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium opacity-90">Avg Amount</h3>
                <DollarSign className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold">{formatCurrency(analytics.avgAmount)}</p>
              <p className="text-xs opacity-75 mt-1">Per Request</p>
            </div>
          </div>
        )}

        {/* Filter & Payouts */}
        <div className="bg-gray-800 rounded-lg shadow-lg overflow-hidden">
          {/* Filter Tabs */}
          <div className="border-b border-gray-700">
            <div className="flex flex-wrap">
              {[
                { id: 'pending', label: 'Pending', count: payouts.filter(p => p.status === 'pending').length },
                { id: 'processing', label: 'Processing', count: payouts.filter(p => p.status === 'processing').length },
                { id: 'completed', label: 'Completed', count: payouts.filter(p => p.status === 'completed').length },
                { id: 'all', label: 'All', count: payouts.length }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setFilterStatus(tab.id)}
                  className={`px-6 py-3 font-medium border-b-2 transition ${
                    filterStatus === tab.id
                      ? 'border-blue-500 text-blue-400 bg-gray-700'
                      : 'border-transparent text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {tab.label}
                  <span className="ml-2 px-2 py-0.5 rounded-full text-xs bg-gray-700">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Payouts List */}
          <div className="divide-y divide-gray-700">
            {filteredPayouts.length > 0 ? (
              filteredPayouts.map(payout => (
                <div key={payout.id} className="p-6 hover:bg-gray-700/50 transition">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        {getStatusIcon(payout.status)}
                        <h3 className="text-lg font-bold text-white">
                          {formatCurrency(payout.amount, payout.currency)}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusBg(payout.status)}`}>
                          {payout.status.charAt(0).toUpperCase() + payout.status.slice(1)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-400">
                        <strong>Tutor:</strong> {payout.tutorName || 'Unknown'} ({payout.tutorEmail || 'N/A'})
                      </p>
                      <p className="text-sm text-gray-400 mt-1">
                        <strong>Requested:</strong> {formatDate(payout.requestedAt)}
                      </p>
                    </div>

                    {/* Action Buttons */}
                    {payout.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setSelectedPayout(payout);
                            setActionType('approve');
                            setShowActionModal(true);
                          }}
                          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition flex items-center gap-2"
                        >
                          <Check className="w-4 h-4" />
                          Approve
                        </button>
                        <button
                          onClick={() => {
                            setSelectedPayout(payout);
                            setActionType('reject');
                            setShowActionModal(true);
                          }}
                          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition flex items-center gap-2"
                        >
                          <X className="w-4 h-4" />
                          Reject
                        </button>
                      </div>
                    )}

                    {payout.status === 'processing' && (
                      <button
                        onClick={() => {
                          setSelectedPayout(payout);
                          setActionType('complete');
                          setShowActionModal(true);
                        }}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition flex items-center gap-2"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Mark Complete
                      </button>
                    )}
                  </div>

                  {/* Bank Details */}
                  {payout.iban && (
                    <div className="bg-gray-700/50 rounded-lg p-4 mt-4 text-sm">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-gray-400">IBAN</p>
                          <p className="font-mono text-white">{payout.iban}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Account Holder</p>
                          <p className="text-white">{payout.accountHolder}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Bank Name</p>
                          <p className="text-white">{payout.bankName}</p>
                        </div>
                        {payout.trackingNumber && (
                          <div>
                            <p className="text-gray-400">Tracking Number</p>
                            <p className="font-mono text-white">{payout.trackingNumber}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {payout.failureReason && (
                    <div className="bg-red-900/20 border border-red-700 rounded-lg p-3 mt-3 text-sm text-red-200">
                      <strong>Failure Reason:</strong> {payout.failureReason}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="p-12 text-center text-gray-400">
                <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No {filterStatus === 'all' ? '' : filterStatus} payouts</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action Modal */}
      {showActionModal && selectedPayout && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-md w-full p-6 border border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">
                {actionType === 'approve' && 'Approve Payout'}
                {actionType === 'reject' && 'Reject Payout'}
                {actionType === 'complete' && 'Mark as Complete'}
              </h3>
              <button
                onClick={() => {
                  setShowActionModal(false);
                  setActionReason('');
                  setTrackingNumber('');
                }}
                className="text-gray-400 hover:text-gray-200"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-gray-700 rounded-lg p-4">
                <p className="text-sm text-gray-400">Amount</p>
                <p className="text-2xl font-bold text-white">
                  {formatCurrency(selectedPayout.amount, selectedPayout.currency)}
                </p>
                <p className="text-sm text-gray-400 mt-2">
                  To: <strong className="text-gray-200">{selectedPayout.tutorName}</strong>
                </p>
              </div>

              {actionType === 'reject' && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Reason for Rejection
                  </label>
                  <textarea
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    placeholder="Explain why this payout is being rejected"
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
                    rows={3}
                  />
                </div>
              )}

              {actionType === 'complete' && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Tracking Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="e.g., TRN20251208123456"
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    This will be sent to the tutor for reference
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowActionModal(false);
                  setActionReason('');
                  setTrackingNumber('');
                }}
                className="flex-1 px-4 py-2 border border-gray-600 rounded-lg text-gray-300 font-medium hover:bg-gray-700 transition disabled:opacity-50"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                onClick={handleAction}
                className={`flex-1 px-4 py-2 rounded-lg text-white font-medium transition disabled:opacity-50 ${
                  actionType === 'approve' ? 'bg-green-600 hover:bg-green-700' :
                  actionType === 'reject' ? 'bg-red-600 hover:bg-red-700' :
                  'bg-blue-600 hover:bg-blue-700'
                }`}
                disabled={submitting || (actionType === 'reject' && !actionReason)}
              >
                {submitting ? 'Processing...' : (
                  actionType === 'approve' ? 'Approve' :
                  actionType === 'reject' ? 'Reject' :
                  'Mark Complete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

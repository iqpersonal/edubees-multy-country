'use client';

import { useEffect, useState, useCallback } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import {
  Calendar, Search, Clock, CheckCircle, XCircle, AlertTriangle,
  IndianRupee, Users, BookOpen, Eye, X, Filter
} from 'lucide-react';

interface Booking {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  teacherId: string;
  teacherName: string;
  classId?: string;
  classTitle?: string;
  subject: string;
  type: 'one-on-one' | 'batch';
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no-show';
  startTime: string;
  endTime?: string;
  duration?: number;
  amount: number;
  currency: string;
  paymentStatus: 'pending' | 'paid' | 'refunded';
  notes?: string;
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-blue-100 text-blue-700',
  completed: 'bg-accent-light/30 text-primary-dark',
  cancelled: 'bg-red-100 text-red-700',
  'no-show': 'bg-orange-100 text-orange-700',
};

const PAYMENT_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  paid: 'bg-accent-light/30 text-primary-dark',
  refunded: 'bg-slate-100 text-slate-700',
};

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPayment, setFilterPayment] = useState<string>('all');
  const [selected, setSelected] = useState<Booking | null>(null);

  const fetchBookings = useCallback(async () => {
    try {
      const snap = await getDocs(collection(db, 'bookings'));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as Booking));
      data.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setBookings(data);
    } catch (err) {
      console.error('Error fetching bookings:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);

  const updateStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, 'bookings', id), {
        status,
        updatedAt: new Date().toISOString(),
      });
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: status as any } : b));
      if (selected?.id === id) setSelected(prev => prev ? { ...prev, status: status as any } : null);
    } catch (err) {
      console.error('Status update failed:', err);
    }
  };

  const filtered = bookings.filter(b => {
    const matchSearch = !search
      || (b.studentName || '').toLowerCase().includes(search.toLowerCase())
      || (b.teacherName || '').toLowerCase().includes(search.toLowerCase())
      || (b.subject || '').toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || b.status === filterStatus;
    const matchPayment = filterPayment === 'all' || b.paymentStatus === filterPayment;
    return matchSearch && matchStatus && matchPayment;
  });

  const stats = {
    total: bookings.length,
    pending: bookings.filter(b => b.status === 'pending').length,
    confirmed: bookings.filter(b => b.status === 'confirmed').length,
    completed: bookings.filter(b => b.status === 'completed').length,
    revenue: bookings.filter(b => b.paymentStatus === 'paid').reduce((sum, b) => sum + (b.amount || 0), 0),
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-secondary" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Bookings</h1>
        <p className="text-slate-500 text-sm mt-1">View and manage all platform bookings</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Bookings', value: stats.total, icon: Calendar, color: 'bg-slate-50 text-slate-700', fmt: false },
          { label: 'Pending', value: stats.pending, icon: Clock, color: 'bg-yellow-50 text-yellow-700', fmt: false },
          { label: 'Confirmed', value: stats.confirmed, icon: CheckCircle, color: 'bg-blue-50 text-blue-700', fmt: false },
          { label: 'Completed', value: stats.completed, icon: CheckCircle, color: 'bg-accent-light/20 text-primary-dark', fmt: false },
          { label: 'Revenue', value: stats.revenue, icon: IndianRupee, color: 'bg-purple-50 text-purple-700', fmt: true },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <div className={`p-2 rounded-lg ${s.color}`}><s.icon className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{s.fmt ? '\u20b9' + s.value.toLocaleString() : s.value}</p>
              <p className="text-xs text-slate-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Search by student, teacher, subject..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary" />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="no-show">No-show</option>
        </select>
        <select value={filterPayment} onChange={e => setFilterPayment(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
          <option value="all">All Payments</option>
          <option value="pending">Payment Pending</option>
          <option value="paid">Paid</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Student</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Teacher</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Subject</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Schedule</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Status</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Payment</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Amount</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-slate-400">No bookings found.</td></tr>
              ) : filtered.map(b => (
                <tr key={b.id} className="hover:bg-slate-50 transition">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{b.studentName || '�'}</div>
                    <div className="text-xs text-slate-400">{b.studentEmail || ''}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{b.teacherName || '�'}</td>
                  <td className="px-4 py-3 text-slate-600">{b.subject || '�'}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {b.startTime ? new Date(b.startTime).toLocaleString() : '�'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[b.status] || 'bg-slate-100 text-slate-700'}`}>
                      {b.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${PAYMENT_COLORS[b.paymentStatus] || 'bg-slate-100 text-slate-700'}`}>
                      {b.paymentStatus || '�'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {b.amount ? '\u20b9' + b.amount.toLocaleString() : '�'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setSelected(b)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-secondary transition" title="View">
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Booking Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-start justify-center pt-10 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 mb-10">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Booking Details</h2>
              <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-slate-100"><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-400 text-xs mb-1">Student</p>
                  <p className="text-slate-700 font-medium">{selected.studentName || '�'}</p>
                  <p className="text-xs text-slate-400">{selected.studentEmail}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Teacher</p>
                  <p className="text-slate-700 font-medium">{selected.teacherName || '�'}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Subject</p>
                  <p className="text-slate-700 font-medium">{selected.subject || '�'}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Type</p>
                  <p className="text-slate-700 font-medium">{selected.type || '�'}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Schedule</p>
                  <p className="text-slate-700 font-medium">{selected.startTime ? new Date(selected.startTime).toLocaleString() : '�'}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Amount</p>
                  <p className="text-slate-700 font-medium">{selected.amount ? '\u20b9' + selected.amount.toLocaleString() : '�'}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Booking Status</p>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[selected.status]}`}>{selected.status}</span>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Payment</p>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${PAYMENT_COLORS[selected.paymentStatus]}`}>{selected.paymentStatus}</span>
                </div>
              </div>
              {selected.notes && (
                <div>
                  <p className="text-slate-400 text-xs mb-1">Notes</p>
                  <p className="text-sm text-slate-600">{selected.notes}</p>
                </div>
              )}
              <div className="text-xs text-slate-400">
                ID: {selected.id}<br />
                Created: {selected.createdAt ? new Date(selected.createdAt).toLocaleString() : '�'}
              </div>

              {/* Status actions */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <p className="w-full text-xs text-slate-400 mb-1">Update Status:</p>
                {['pending','confirmed','completed','cancelled','no-show'].filter(s => s !== selected.status).map(s => (
                  <button key={s} onClick={() => updateStatus(selected.id, s)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${STATUS_COLORS[s]} hover:opacity-80`}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

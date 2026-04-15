'use client';

import { useEffect, useState } from 'react';
import {
  Search, Filter, MoreHorizontal, UserPlus, Shield,
  ChevronDown, Check, X, AlertCircle, Loader2
} from 'lucide-react';
import { collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

interface UserData {
  id: string;
  name?: string;
  email?: string;
  role?: string;
  phoneNumber?: string;
  createdAt?: string;
  updatedAt?: string;
}

const ROLES = ['super-admin', 'admin', 'teacher', 'student'];
const ROLE_COLORS: Record<string, string> = {
  'super-admin': 'bg-red-100 text-red-700',
  'admin': 'bg-orange-100 text-orange-700',
  'school-admin': 'bg-orange-100 text-orange-700',
  'teacher': 'bg-accent-light/30 text-primary-dark',
  'student': 'bg-blue-100 text-blue-700',
};

export default function UsersPage() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      await loadUsers();
      // Get current user role from the loaded users
      const snap = await getDocs(collection(db, 'users'));
      snap.forEach(d => {
        if (d.id === user.uid) setCurrentUserRole(d.data().role || 'student');
      });
    });
    return () => unsub();
  }, []);

  const loadUsers = async () => {
    try {
      const snap = await getDocs(collection(db, 'users'));
      const list: UserData[] = snap.docs.map(d => ({ id: d.id, ...d.data() })) as UserData[];
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setUsers(list);
    } catch (err) {
      console.error('Error loading users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    if (currentUserRole !== 'super-admin') {
      alert('Only super-admins can change user roles.');
      return;
    }
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', userId), {
        role: newRole,
        updatedAt: new Date().toISOString(),
      });
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
      setEditingRole(null);
    } catch (err) {
      console.error('Error updating role:', err);
      alert('Failed to update role. Make sure Firestore rules allow this operation.');
    } finally {
      setSaving(false);
    }
  };

  const filteredUsers = users.filter(u => {
    const matchSearch = !searchTerm ||
      (u.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const roleCounts = users.reduce((acc, u) => {
    const r = u.role || 'student';
    acc[r] = (acc[r] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-secondary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          <p className="text-slate-500 mt-1">{users.length} total users</p>
        </div>
      </div>

      {/* Role Filter Chips */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setRoleFilter('all')}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            roleFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          All ({users.length})
        </button>
        {ROLES.map(role => (
          <button
            key={role}
            onClick={() => setRoleFilter(role)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors capitalize ${
              roleFilter === role ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {role} ({roleCounts[role] || 0})
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search by name or email..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none text-sm"
        />
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">User</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Role</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Joined</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">UID</th>
                {currentUserRole === 'super-admin' && (
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                    No users found
                  </td>
                </tr>
              ) : (
                filteredUsers.map(user => (
                  <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-sm font-bold text-slate-600">
                          {(user.name || user.email || '?')[0]?.toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900">{user.name || 'No name'}</p>
                          <p className="text-xs text-slate-500">{user.email || 'No email'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${ROLE_COLORS[user.role || 'student'] || 'bg-slate-100 text-slate-700'}`}>
                        {user.role || 'student'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-6 py-4">
                      <code className="text-xs text-slate-400 bg-slate-50 px-2 py-1 rounded">{user.id.slice(0, 12)}...</code>
                    </td>
                    {currentUserRole === 'super-admin' && (
                      <td className="px-6 py-4">
                        {editingRole === user.id ? (
                          <div className="flex items-center gap-2">
                            <select
                              defaultValue={user.role || 'student'}
                              onChange={e => handleRoleChange(user.id, e.target.value)}
                              disabled={saving}
                              className="text-sm border border-slate-200 rounded-lg px-2 py-1.5 focus:border-secondary outline-none"
                            >
                              {ROLES.map(r => (
                                <option key={r} value={r}>{r}</option>
                              ))}
                            </select>
                            <button onClick={() => setEditingRole(null)} className="text-slate-400 hover:text-slate-600">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setEditingRole(user.id)}
                            className="text-sm text-secondary hover:text-primary-dark font-medium"
                          >
                            Change Role
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
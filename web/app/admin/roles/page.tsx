'use client';

import { useEffect, useState, useCallback } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import {
  Shield, Users, Search, ChevronRight, Crown, GraduationCap,
  BookOpen, UserCheck, AlertTriangle, CheckCircle, X, Save, Loader2
} from 'lucide-react';

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

const ROLES = [
  {
    id: 'super-admin',
    label: 'Super Admin',
    icon: Crown,
    color: 'bg-purple-100 text-purple-700 border-purple-200',
    ringColor: 'ring-purple-200',
    description: 'Full platform control. Can manage all settings, roles, users, and data.',
    permissions: [
      'All admin permissions',
      'Manage platform settings',
      'Assign/revoke admin roles',
      'Access Firestore and storage directly',
      'Toggle maintenance mode',
      'View financial reports',
    ],
  },
  {
    id: 'admin',
    label: 'Admin',
    icon: Shield,
    color: 'bg-blue-100 text-blue-700 border-blue-200',
    ringColor: 'ring-blue-200',
    description: 'Platform administration. Can manage users, courses, teachers, and content.',
    permissions: [
      'Manage courses (CRUD)',
      'Manage syllabus (CRUD)',
      'Verify/reject teachers',
      'Manage bookings',
      'View all user profiles',
      'Manage payouts',
    ],
  },
  {
    id: 'teacher',
    label: 'Teacher',
    icon: GraduationCap,
    color: 'bg-accent-light/30 text-primary-dark border-accent-light',
    ringColor: 'ring-accent-light',
    description: 'Teaching role. Can create courses, manage availability, and view bookings.',
    permissions: [
      'Create & manage own courses',
      'Set availability slots',
      'View own bookings',
      'Upload recordings',
      'View own profile & stats',
      'Request payouts',
    ],
  },
  {
    id: 'student',
    label: 'Student',
    icon: BookOpen,
    color: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    ringColor: 'ring-yellow-200',
    description: 'Student role. Can browse content, book courses, and access learning materials.',
    permissions: [
      'Browse courses & tutors',
      'Book courses (live/recorded)',
      'Use AI homework helper',
      'Take AI quizzes',
      'View own bookings',
      'Manage own profile',
    ],
  },
];

export default function RolesPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [changingUser, setChangingUser] = useState<string | null>(null);
  const [newRole, setNewRole] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      const snap = await getDocs(collection(db, 'users'));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as UserRecord));
      data.sort((a, b) => (a.name || a.email || '').localeCompare(b.name || b.email || ''));
      setUsers(data);
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const roleStats = ROLES.map(r => ({
    ...r,
    count: users.filter(u => u.role === r.id).length,
  }));

  const filteredUsers = users.filter(u => {
    const matchSearch = !search || (u.name || '').toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = !selectedRole || u.role === selectedRole;
    return matchSearch && matchRole;
  });

  const handleRoleChange = async (userId: string) => {
    if (!newRole || saving) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', userId), {
        role: newRole,
        updatedAt: new Date().toISOString(),
      });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
      setChangingUser(null);
      setNewRole('');
    } catch (err) {
      console.error('Role change failed:', err);
    } finally {
      setSaving(false);
    }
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
        <h1 className="text-2xl font-bold text-slate-900">Roles & Permissions</h1>
        <p className="text-slate-500 text-sm mt-1">Manage user roles and access control (super-admin only)</p>
      </div>

      {/* Role Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {roleStats.map(role => (
          <button
            key={role.id}
            onClick={() => setSelectedRole(selectedRole === role.id ? null : role.id)}
            className={`text-left p-5 rounded-xl border-2 transition-all ${
              selectedRole === role.id
                ? role.color + ' ring-2 ' + role.ringColor
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <role.icon className="w-6 h-6" />
              <span className="text-2xl font-bold">{role.count}</span>
            </div>
            <h3 className="font-bold text-sm">{role.label}</h3>
            <p className="text-xs mt-1 opacity-70 line-clamp-2">{role.description}</p>
          </button>
        ))}
      </div>

      {/* Role Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {ROLES.map(role => (
          <div key={role.id} className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2 rounded-lg ${role.color}`}>
                <role.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">{role.label}</h3>
                <p className="text-xs text-slate-500">{role.description}</p>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Permissions</p>
              {role.permissions.map((perm, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-3.5 h-3.5 text-secondary flex-shrink-0" />
                  <span>{perm}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* User Role Assignment */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-slate-500" /> Role Assignment
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {selectedRole ? `Showing ${selectedRole} users. Click a role card above to filter.` : 'Click a role card above to filter, or search below.'}
          </p>
        </div>

        <div className="p-4 border-b border-slate-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Search by name or email..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">User</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Current Role</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-600">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr><td colSpan={3} className="px-4 py-12 text-center text-slate-400">No users found.</td></tr>
              ) : filteredUsers.slice(0, 50).map(u => {
                const role = ROLES.find(r => r.id === u.role);
                return (
                  <tr key={u.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{u.name || 'Unnamed'}</div>
                      <div className="text-xs text-slate-400">{u.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${role?.color || 'bg-slate-100 text-slate-700'}`}>
                        {u.role || 'none'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {changingUser === u.id ? (
                        <div className="inline-flex items-center gap-2">
                          <select value={newRole} onChange={e => setNewRole(e.target.value)} className="px-2 py-1 border border-slate-200 rounded text-xs bg-white">
                            <option value="">Select role</option>
                            {ROLES.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
                          </select>
                          <button onClick={() => handleRoleChange(u.id)} disabled={!newRole || saving} className="p-1 rounded bg-accent-light/30 text-primary-dark hover:bg-accent-light/30 disabled:opacity-50 transition">
                            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                          </button>
                          <button onClick={() => { setChangingUser(null); setNewRole(''); }} className="p-1 rounded hover:bg-slate-100 text-slate-400 transition">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button onClick={() => { setChangingUser(u.id); setNewRole(u.role); }} className="text-xs text-secondary hover:text-primary-dark font-medium transition">
                          Change Role
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredUsers.length > 50 && (
          <div className="p-3 text-center text-xs text-slate-400 border-t border-slate-100">
            Showing first 50 of {filteredUsers.length} users. Use search to narrow results.
          </div>
        )}
      </section>
    </div>
  );
}

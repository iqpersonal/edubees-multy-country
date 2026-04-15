'use client';

import { useEffect, useState } from 'react';
import {
  Users, GraduationCap, BookOpen, TrendingUp,
  ArrowUpRight, ArrowDownRight, Clock, UserPlus
} from 'lucide-react';
import { collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

interface Stats {
  totalUsers: number;
  teachers: number;
  students: number;
  totalBookings: number;
  recentSignups: { id: string; name: string; email: string; role: string; createdAt: string }[];
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      await loadStats();
    });
    return () => unsub();
  }, []);

  const loadStats = async () => {
    try {
      const usersSnap = await getDocs(collection(db, 'users'));
      const users = usersSnap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];

      const teachers = users.filter(u => u.role === 'teacher');
      const students = users.filter(u => u.role === 'student' || (!u.role));

      let totalBookings = 0;
      try {
        const bookingsSnap = await getDocs(collection(db, 'bookings'));
        totalBookings = bookingsSnap.size;
      } catch {}

      const recentSignups = [...users]
        .filter(u => u.createdAt)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        .slice(0, 5)
        .map(u => ({
          id: u.id,
          name: u.name || u.displayName || u.email?.split('@')[0] || 'Unknown',
          email: u.email || '',
          role: u.role || 'student',
          createdAt: u.createdAt || '',
        }));

      setStats({
        totalUsers: users.length,
        teachers: teachers.length,
        students: students.length,
        totalBookings,
        recentSignups,
      });
    } catch (err) {
      console.error('Error loading stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-secondary" />
      </div>
    );
  }

  const kpis = [
    {
      label: 'Total Users',
      value: stats?.totalUsers || 0,
      icon: Users,
      color: 'bg-blue-50 text-blue-600',
      iconBg: 'bg-blue-100',
    },
    {
      label: 'Teachers',
      value: stats?.teachers || 0,
      icon: GraduationCap,
      color: 'bg-accent-light/20 text-secondary',
      iconBg: 'bg-accent-light/30',
    },
    {
      label: 'Students',
      value: stats?.students || 0,
      icon: BookOpen,
      color: 'bg-purple-50 text-purple-600',
      iconBg: 'bg-purple-100',
    },
    {
      label: 'Total Bookings',
      value: stats?.totalBookings || 0,
      icon: TrendingUp,
      color: 'bg-amber-50 text-amber-600',
      iconBg: 'bg-amber-100',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">Platform overview and key metrics</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(kpi => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${kpi.iconBg}`}>
                  <Icon className={`w-5 h-5 ${kpi.color.split(' ')[1]}`} />
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900">{kpi.value}</p>
              <p className="text-sm text-slate-500 mt-1">{kpi.label}</p>
            </div>
          );
        })}
      </div>

      {/* Recent Signups + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Signups */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Recent Signups</h2>
            <a href="/admin/users" className="text-sm text-secondary hover:text-primary-dark font-medium no-underline">
              View all &rarr;
            </a>
          </div>
          {stats?.recentSignups.length === 0 ? (
            <p className="text-slate-400 text-sm py-8 text-center">No users yet</p>
          ) : (
            <div className="space-y-3">
              {stats?.recentSignups.map(user => (
                <div key={user.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-sm font-bold text-slate-600">
                    {user.name[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{user.name}</p>
                    <p className="text-xs text-slate-500 truncate">{user.email}</p>
                  </div>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                    user.role === 'super-admin' ? 'bg-red-100 text-red-700' :
                    user.role === 'admin' ? 'bg-orange-100 text-orange-700' :
                    user.role === 'teacher' ? 'bg-accent-light/30 text-primary-dark' :
                    'bg-blue-100 text-blue-700'
                  }`}>
                    {user.role}
                  </span>
                  <span className="text-xs text-slate-400">
                    {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <a href="/admin/users" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 border border-slate-100 transition-colors no-underline">
              <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center">
                <UserPlus className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">Manage Users</p>
                <p className="text-xs text-slate-500">View and edit user roles</p>
              </div>
            </a>
            <a href="/admin/syllabus" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 border border-slate-100 transition-colors no-underline">
              <div className="w-9 h-9 rounded-lg bg-accent-light/30 flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-secondary" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">Manage Syllabus</p>
                <p className="text-xs text-slate-500">CBSE & Kerala boards</p>
              </div>
            </a>
            <a href="/admin/classes" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 border border-slate-100 transition-colors no-underline">
              <div className="w-9 h-9 rounded-lg bg-purple-100 flex items-center justify-center">
                <GraduationCap className="w-4 h-4 text-purple-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">Courses</p>
                <p className="text-xs text-slate-500">View and manage sessions</p>
              </div>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
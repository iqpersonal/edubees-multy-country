'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import {
  LayoutDashboard, Users, BookOpen, GraduationCap, Calendar,
  DollarSign, Settings, Shield, LogOut, Menu, X, ChevronDown
} from 'lucide-react';

type Role = 'super-admin' | 'admin' | 'teacher' | 'student';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  minRole: Role;
  section: string;
}

const ROLE_LEVEL: Record<string, number> = {
  'super-admin': 4,
  'admin': 3,
  'school-admin': 3,
  'teacher': 2,
  'student': 1,
};

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard',   href: '/admin',          icon: LayoutDashboard, minRole: 'admin', section: 'Core' },
  { label: 'Users',       href: '/admin/users',    icon: Users,           minRole: 'admin', section: 'Users' },
  { label: 'Syllabus',    href: '/admin/syllabus',  icon: BookOpen,       minRole: 'admin', section: 'Academic' },
  { label: 'Courses',     href: '/admin/classes',   icon: GraduationCap,  minRole: 'admin', section: 'Academic' },
  { label: 'Teachers',    href: '/admin/teachers',  icon: GraduationCap,  minRole: 'admin', section: 'Academic' },
  { label: 'Bookings',    href: '/admin/bookings',  icon: Calendar,       minRole: 'admin', section: 'Finance' },
  { label: 'Payouts',     href: '/admin/payouts',   icon: DollarSign,     minRole: 'admin', section: 'Finance' },
  { label: 'Settings',    href: '/admin/settings',  icon: Settings,       minRole: 'super-admin', section: 'Platform' },
  { label: 'Roles',       href: '/admin/roles',     icon: Shield,         minRole: 'super-admin', section: 'Platform' },
];

function hasAccess(userRole: string, minRole: Role): boolean {
  return (ROLE_LEVEL[userRole] || 0) >= (ROLE_LEVEL[minRole] || 99);
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [userRole, setUserRole] = useState<string>('');
  const [userName, setUserName] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) { router.push('/login'); return; }
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        const role = snap.exists() ? snap.data().role || 'student' : 'student';
        if (!hasAccess(role, 'admin')) {
          router.push('/dashboard');
          return;
        }
        setUserRole(role);
        setUserName(snap.exists() ? snap.data().name || user.displayName || '' : user.displayName || '');
        setUserEmail(user.email || '');
      } catch {
        router.push('/dashboard');
        return;
      }
      setLoading(false);
    });
    return () => unsub();
  }, [router]);

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/login');
  };

  const visibleItems = NAV_ITEMS.filter(item => hasAccess(userRole, item.minRole));
  const sections = [...new Set(visibleItems.map(i => i.section))];

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname.startsWith(href);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-secondary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col transition-transform lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Logo */}
        <div className="h-16 flex items-center gap-3 px-5 border-b border-slate-700/50">
          <div className="relative w-8 h-8">
            <Image src="/logo.png" alt="Logo" fill className="object-contain" />
          </div>
          <span className="font-bold text-lg">EduBees Admin</span>
          <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          {sections.map(section => (
            <div key={section}>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-3 mb-2">{section}</p>
              <ul className="space-y-1">
                {visibleItems.filter(i => i.section === section).map(item => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors no-underline ${
                          active
                            ? 'bg-secondary text-white'
                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        <Icon className="w-5 h-5 flex-shrink-0" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* User card */}
        <div className="border-t border-slate-700/50 p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-sm font-bold">
              {userName ? userName[0].toUpperCase() : 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{userName || 'Admin'}</p>
              <p className="text-xs text-slate-400 truncate">{userRole}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 lg:ml-64">
        {/* Top bar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center px-4 lg:px-8 sticky top-0 z-30">
          <button className="lg:hidden mr-4" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-6 h-6 text-slate-600" />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-500 hidden sm:block">{userEmail}</span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent-light/30 text-primary-dark capitalize">
              {userRole}
            </span>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
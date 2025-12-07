'use client';

import { useEffect, useState } from 'react';
import {
    BookOpen, Users, Calendar, DollarSign, BarChart3, Search, Filter,
    MoreHorizontal, ArrowLeft, TrendingUp, Shield, GraduationCap,
    CheckCircle, XCircle, Clock, AlertCircle, ChevronLeft, ChevronRight
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { collection, getDocs, query, where, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

interface UserData {
    id: string;
    name?: string;
    email?: string;
    role?: string;
    phoneNumber?: string;
    createdAt?: string;
}

interface BookingData {
    id: string;
    subject: string;
    date: string;
    time: string;
    status: string;
    studentId: string;
    tutorId: string;
    tutorName?: string;
    price?: number;
}

export default function AdminPage() {
    const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'bookings'>('overview');
    const [users, setUsers] = useState<UserData[]>([]);
    const [bookings, setBookings] = useState<BookingData[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                router.push('/login');
                return;
            }
            setCurrentUser(user);

            // Verify Admin Role
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            if (!userDoc.exists() || userDoc.data().role !== 'school-admin') {
                alert("Access Denied: Admins only.");
                router.push('/dashboard');
                return;
            }

            fetchData();
        });

        return () => unsubscribe();
    }, [router]);

    const fetchData = async () => {
        try {
            // Fetch Users
            const usersSnap = await getDocs(collection(db, 'users'));
            const usersList: UserData[] = [];
            usersSnap.forEach(doc => usersList.push({ id: doc.id, ...doc.data() }));
            setUsers(usersList);

            // Fetch Bookings
            const bookingsSnap = await getDocs(collection(db, 'bookings'));
            const bookingsList: BookingData[] = [];
            bookingsSnap.forEach(doc => bookingsList.push({ id: doc.id, ...doc.data() } as BookingData));
            setBookings(bookingsList);
        } catch (error) {
            console.error("Error fetching admin data:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleRoleUpdate = async (userId: string, newRole: string) => {
        if (!confirm(`Are you sure you want to change this user's role to ${newRole}?`)) return;
        try {
            await updateDoc(doc(db, 'users', userId), { role: newRole });
            setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
        } catch (error) {
            console.error("Error updating role:", error);
            alert("Failed to update role.");
        }
    };

    // Derived State for Filtering
    const filteredUsers = users.filter(u =>
    (u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.phoneNumber?.includes(searchTerm))
    );

    const filteredBookings = bookings.filter(b =>
    (b.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.tutorName?.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    // Stats Calculation
    const totalRevenue = bookings.filter(b => b.status === 'confirmed').length * 50;
    const totalStudents = users.filter(u => u.role === 'student' || !u.role).length;
    const totalTutors = users.filter(u => u.role === 'tutor').length;
    const activeBookingsCount = bookings.filter(b => b.status === 'confirmed' || b.status === 'pending').length;

    if (loading) {
        return (
            <div className="min-h-screen flex justify-center items-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900">
            {/* Sidebar */}
            <aside className="w-72 bg-slate-900 text-white flex flex-col fixed h-full shadow-2xl z-20">
                <div className="p-8 border-b border-slate-800">
                    <Link href="/" className="text-2xl font-bold flex items-center gap-3 text-white">
                        <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
                            <BookOpen className="w-6 h-6 text-white" />
                        </div>
                        <span>Talimi <span className="text-primary font-normal text-sm block">Admin</span></span>
                    </Link>
                </div>

                <nav className="flex-1 p-6 space-y-4">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 px-4">Main Menu</div>
                    {[
                        { id: 'overview', icon: BarChart3, label: 'Overview' },
                        { id: 'users', icon: Users, label: 'User Management' },
                        { id: 'bookings', icon: Calendar, label: 'Bookings' },
                        { id: 'finance', icon: DollarSign, label: 'Finance' },
                    ].map((item) => (
                        <button
                            key={item.id}
                            onClick={() => setActiveTab(item.id as any)}
                            className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all duration-200 group ${activeTab === item.id
                                    ? 'bg-primary text-white shadow-lg shadow-primary/25'
                                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                                }`}
                        >
                            <item.icon className="w-5 h-5 group-hover:scale-110 transition-transform" />
                            <span className="font-medium">{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="p-6 border-t border-slate-800 bg-slate-900/50">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-purple-500 flex items-center justify-center font-bold text-white shadow-lg">
                            {currentUser?.email?.charAt(0).toUpperCase()}
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-sm font-bold text-white truncate">{currentUser?.email}</p>
                            <p className="text-xs text-primary">Super Admin</p>
                        </div>
                    </div>
                    <Link href="/dashboard" className="w-full flex items-center justify-center gap-2 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 py-3 rounded-xl transition text-sm font-medium border border-slate-700">
                        <ArrowLeft className="w-4 h-4" /> Exit to App
                    </Link>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 ml-72 p-8 lg:p-12 overflow-y-auto">
                <header className="flex justify-between items-center mb-10">
                    <div>
                        <h1 className="text-4xl font-bold text-slate-900 mb-2 capitalize">{activeTab.replace('-', ' ')}</h1>
                        <p className="text-slate-500">Manage your school platform efficiently.</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 pr-4 py-3 w-64 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition bg-white shadow-sm"
                            />
                        </div>
                        <button className="p-3 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 hover:text-primary transition shadow-sm">
                            <Filter className="w-5 h-5" />
                        </button>
                    </div>
                </header>

                {activeTab === 'overview' && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {[
                                { label: 'Total Revenue', value: `$${totalRevenue.toLocaleString()}`, icon: DollarSign, color: 'text-green-600', bg: 'bg-green-100', trend: '+12%' },
                                { label: 'Active Students', value: totalStudents, icon: GraduationCap, color: 'text-blue-600', bg: 'bg-blue-100', trend: '+5%' },
                                { label: 'Verified Tutors', value: totalTutors, icon: Shield, color: 'text-purple-600', bg: 'bg-purple-100', trend: '+2%' },
                                { label: 'Classes Conducted', value: activeBookingsCount, icon: BookOpen, color: 'text-orange-600', bg: 'bg-orange-100', trend: '+8%' },
                            ].map((stat, i) => (
                                <div key={i} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className={`p-4 rounded-2xl ${stat.bg} ${stat.color}`}>
                                            <stat.icon className="w-6 h-6" />
                                        </div>
                                        <span className="flex items-center text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full">
                                            <TrendingUp className="w-3 h-3 mr-1" /> {stat.trend}
                                        </span>
                                    </div>
                                    <h3 className="text-3xl font-bold text-slate-900 mb-1">{stat.value}</h3>
                                    <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
                                </div>
                            ))}
                        </div>

                        <div className="grid lg:grid-cols-3 gap-8">
                            <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
                                <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                                    <Clock className="w-5 h-5 text-primary" /> Recent Activity
                                </h2>
                                <div className="space-y-4">
                                    {bookings.slice(0, 5).map((booking) => (
                                        <div key={booking.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100/50 hover:bg-slate-100 transition duration-200">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-slate-400 border border-slate-200 shadow-sm">
                                                    <Calendar className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-900">{booking.subject || 'Class Session'}</p>
                                                    <p className="text-slate-500 text-sm flex items-center gap-2">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                                                        {booking.date} at {booking.time || new Date(booking.date).toLocaleTimeString()}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize border ${booking.status === 'confirmed' ? 'bg-green-50 text-green-600 border-green-100' :
                                                    booking.status === 'pending' ? 'bg-yellow-50 text-yellow-600 border-yellow-100' :
                                                        'bg-slate-50 text-slate-500 border-slate-100'
                                                }`}>
                                                {booking.status}
                                            </span>
                                        </div>
                                    ))}
                                    {bookings.length === 0 && <p className="text-slate-500 italic text-center py-4">No recent activity.</p>}
                                </div>
                            </div>

                            <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 text-white">
                                <h2 className="text-xl font-bold mb-4">Quick Actions</h2>
                                <p className="text-slate-400 text-sm mb-8 leading-relaxed">
                                    Common administrative tasks you can perform right now.
                                </p>
                                <div className="space-y-3">
                                    <button onClick={() => setActiveTab('users')} className="w-full py-3 px-4 bg-white/10 hover:bg-white/20 rounded-xl flex items-center gap-3 transition font-medium text-sm backdrop-blur-sm">
                                        <Users className="w-4 h-4" /> Manage Users
                                    </button>
                                    <button className="w-full py-3 px-4 bg-white/10 hover:bg-white/20 rounded-xl flex items-center gap-3 transition font-medium text-sm backdrop-blur-sm">
                                        <AlertCircle className="w-4 h-4" /> Review Reports
                                    </button>
                                    <button className="w-full py-3 px-4 bg-primary hover:bg-primary-dark rounded-xl flex items-center gap-3 transition font-bold text-sm shadow-lg shadow-primary/25 mt-4">
                                        Create Announcement
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'users' && (
                    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50/50 border-b border-slate-100">
                                <tr>
                                    <th className="p-6 font-bold text-slate-500 text-xs uppercase tracking-wider">User Profile</th>
                                    <th className="p-6 font-bold text-slate-500 text-xs uppercase tracking-wider">Role</th>
                                    <th className="p-6 font-bold text-slate-500 text-xs uppercase tracking-wider">Contact</th>
                                    <th className="p-6 font-bold text-slate-500 text-xs uppercase tracking-wider text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredUsers.map((user) => (
                                    <tr key={user.id} className="hover:bg-slate-50 transition group">
                                        <td className="p-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 border border-slate-200">
                                                    {(user.name || user.email || 'U').charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-slate-900">{user.name || 'No Name'}</div>
                                                    <div className="text-xs text-slate-400 font-mono">UID: {user.id.substring(0, 6)}...</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase border ${user.role === 'tutor' ? 'bg-purple-100 text-purple-700 border-purple-200' :
                                                    user.role === 'school-admin' ? 'bg-red-100 text-red-700 border-red-200' :
                                                        'bg-blue-100 text-blue-700 border-blue-200'
                                                }`}>
                                                {user.role || 'student'}
                                            </span>
                                        </td>
                                        <td className="p-6 text-sm text-slate-600">
                                            {user.email || user.phoneNumber || 'N/A'}
                                        </td>
                                        <td className="p-6 text-right">
                                            <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                {user.role !== 'tutor' && (
                                                    <button
                                                        onClick={() => handleRoleUpdate(user.id, 'tutor')}
                                                        className="px-3 py-1.5 text-xs font-bold text-purple-600 bg-purple-50 hover:bg-purple-100 rounded-lg transition"
                                                    >
                                                        Make Tutor
                                                    </button>
                                                )}
                                                {user.role === 'tutor' && (
                                                    <button
                                                        onClick={() => handleRoleUpdate(user.id, 'student')}
                                                        className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                                                    >
                                                        Demote
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {filteredUsers.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="p-8 text-center text-slate-500">No users found matching your search.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {activeTab === 'bookings' && (
                    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                        {/* Placeholder for complex table - existing logic works, just needs UI cleanup */}
                        <div className="p-12 text-center">
                            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Calendar className="w-8 h-8 text-slate-400" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900">Bookings Management</h3>
                            <p className="text-slate-500">Detailed bookings table coming soon. (Use Overview for now)</p>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

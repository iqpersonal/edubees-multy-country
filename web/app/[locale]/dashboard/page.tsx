'use client';

import { useEffect, useState } from 'react';
import { db, auth } from '@/lib/firebase';
import { collection, query, where, getDocs, orderBy, doc, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { BookOpen, Calendar, Clock, Video, ArrowRight, LogOut, XCircle, Sparkles, BrainCircuit } from 'lucide-react';
import Link from 'next/link';

interface Booking {
    id: string;
    tutorName: string;
    slot: string;
    status: string;
    price: number;
    currency: string;
}

export default function DashboardPage() {
    const [user, setUser] = useState<any>(null);
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const [userData, setUserData] = useState<any>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.push('/login');
                return;
            }
            setUser(currentUser);

            // Fetch User Profile for Role
            try {
                const userDoc = await import('firebase/firestore').then(mod => mod.getDoc(mod.doc(db, 'users', currentUser.uid)));
                if (userDoc.exists()) {
                    setUserData(userDoc.data());
                }
            } catch (error) {
                console.error("Error fetching user profile:", error);
            }

            // Fetch Bookings
            try {
                const q = query(
                    collection(db, 'bookings'),
                    where('studentId', '==', currentUser.uid)
                );
                const querySnapshot = await getDocs(q);
                const fetchedBookings: Booking[] = [];
                querySnapshot.forEach((doc) => {
                    fetchedBookings.push({ id: doc.id, ...doc.data() } as Booking);
                });
                setBookings(fetchedBookings);
            } catch (err) {
                console.error("Error fetching bookings:", err);
            } finally {
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, [router]);

    const handleCancel = async (bookingId: string) => {
        if (!confirm('Are you sure you want to cancel this booking?')) return;

        try {
            await updateDoc(doc(db, 'bookings', bookingId), {
                status: 'cancelled'
            });

            // Update local state
            setBookings(bookings.map(b =>
                b.id === bookingId ? { ...b, status: 'cancelled' } : b
            ));
        } catch (err) {
            console.error("Error cancelling booking:", err);
            alert("Failed to cancel booking. Please try again.");
        }
    };

    const handleLogout = async () => {
        await import('firebase/auth').then(mod => mod.signOut(auth));
        router.push('/login');
    };

    if (loading) {
        return (
            <div className="min-h-screen flex justify-center items-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <main className="min-h-screen bg-slate-50">
            {/* Navbar */}
            <nav className="w-full py-6 px-8 flex justify-between items-center bg-white sticky top-0 z-50 border-b border-slate-100">
                <Link href="/" className="text-2xl font-bold text-primary flex items-center gap-2">
                    <BookOpen className="w-8 h-8" />
                    <span>Talimi</span>
                </Link>
                <div className="flex items-center gap-4">
                    {userData?.role === 'school-admin' && (
                        <Link href="/admin" className="hidden md:block text-slate-400 font-medium hover:text-slate-900 transition text-sm">
                            Admin Panel
                        </Link>
                    )}

                    <div className="flex items-center gap-3 pl-4 border-l border-slate-100">
                        <div className="text-right hidden md:block">
                            <div className="text-sm font-bold text-slate-900">{user?.displayName || userData?.name || 'Student'}</div>
                            <div className="text-xs text-slate-500 capitalize">{userData?.role || 'student'}</div>
                        </div>
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold">
                            {(user?.displayName || userData?.name || 'S').charAt(0).toUpperCase()}
                        </div>
                        <button
                            onClick={handleLogout}
                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition ml-2"
                            title="Sign Out"
                        >
                            <LogOut className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </nav>

            <div className="max-w-6xl mx-auto px-4 py-12 md:px-8">
                <h1 className="text-3xl font-bold text-slate-900 mb-8">My Dashboard</h1>

                <div className="grid md:grid-cols-3 gap-8">
                    {/* Main Content: Bookings */}
                    <div className="md:col-span-2 space-y-6">
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                            <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                                <Calendar className="w-5 h-5 text-primary" /> Upcoming Sessions
                            </h2>

                            {bookings.length === 0 ? (
                                <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mx-auto mb-4">
                                        <Calendar className="w-8 h-8" />
                                    </div>
                                    <h3 className="text-lg font-bold text-slate-900 mb-2">No bookings yet</h3>
                                    <p className="text-slate-500 mb-6">Find a tutor and book your first lesson!</p>
                                    <Link href="/tutors">
                                        <button className="px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition shadow-lg shadow-primary/20">
                                            Find a Tutor
                                        </button>
                                    </Link>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {bookings.map((booking) => (
                                        <div key={booking.id} className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 rounded-xl border border-slate-100 hover:border-primary/30 hover:shadow-md transition bg-white group">
                                            <div className="flex items-center gap-4 mb-4 md:mb-0">
                                                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                                                    <Video className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-slate-900">{booking.tutorName}</h3>
                                                    <div className="flex items-center gap-2 text-sm text-slate-500">
                                                        <Clock className="w-4 h-4" />
                                                        <span>{booking.slot}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-4 w-full md:w-auto">
                                                <span className={`px-3 py-1 text-xs font-bold rounded-full border ${booking.status === 'confirmed' ? 'bg-green-50 text-green-600 border-green-100' :
                                                    booking.status === 'cancelled' ? 'bg-red-50 text-red-600 border-red-100' :
                                                        booking.status === 'pending_payment' ? 'bg-orange-50 text-orange-600 border-orange-100' :
                                                            'bg-yellow-50 text-yellow-600 border-yellow-100'
                                                    }`}>
                                                    {booking.status === 'pending_payment' ? 'PAYMENT PENDING' : booking.status.toUpperCase()}
                                                </span>

                                                {booking.status === 'pending_payment' && (
                                                    <Link href={`/payment/${booking.id}`}>
                                                        <button className="px-4 py-2 bg-primary text-white text-sm font-bold rounded-lg hover:bg-primary-dark transition shadow-lg shadow-primary/20">
                                                            Pay Now
                                                        </button>
                                                    </Link>
                                                )}

                                                {booking.status === 'confirmed' && (
                                                    <Link href={`/classroom/${booking.id}`}>
                                                        <button className="px-4 py-2 bg-slate-50 text-slate-600 text-sm font-bold rounded-lg hover:bg-primary hover:text-white transition">
                                                            Join
                                                        </button>
                                                    </Link>
                                                )}

                                                {booking.status !== 'cancelled' && (
                                                    <button
                                                        onClick={() => handleCancel(booking.id)}
                                                        className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition"
                                                        title="Cancel Booking"
                                                    >
                                                        <XCircle className="w-5 h-5" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Sidebar: Quick Stats / Actions */}
                    <div className="space-y-6">
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                            <h3 className="font-bold text-slate-900 mb-4">Quick Actions</h3>
                            <div className="space-y-3">
                                <Link href="/tutors" className="block w-full p-3 bg-slate-50 rounded-xl text-slate-600 hover:bg-primary/5 hover:text-primary transition flex items-center justify-between group">
                                    <span className="font-medium">Browse Tutors</span>
                                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                                </Link>
                                <Link href="/profile" className="w-full p-3 bg-slate-50 rounded-xl text-slate-600 hover:bg-primary/5 hover:text-primary transition flex items-center justify-between group">
                                    <span className="font-medium">My Profile</span>
                                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                                </Link>
                                <Link href="/ai-helper" className="w-full p-3 bg-purple-50 rounded-xl text-purple-700 hover:bg-purple-100 transition flex items-center justify-between group border border-purple-100">
                                    <span className="font-bold flex items-center gap-2">
                                        <Sparkles className="w-4 h-4" /> AI Homework Helper
                                    </span>
                                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                                </Link>
                                <Link href="/quiz" className="w-full p-3 bg-indigo-50 rounded-xl text-indigo-700 hover:bg-indigo-100 transition flex items-center justify-between group border border-indigo-100">
                                    <span className="font-bold flex items-center gap-2">
                                        <BrainCircuit className="w-4 h-4" /> AI Quiz Generator
                                    </span>
                                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                                </Link>
                                {userData?.role === 'tutor' && (
                                    <Link href="/dashboard/tutors/courses/create" className="block w-full p-3 bg-teal-50 rounded-xl text-teal-700 hover:bg-teal-100 transition flex items-center justify-between group border border-teal-100">
                                        <span className="font-bold flex items-center gap-2">
                                            <BookOpen className="w-4 h-4" /> Create Course
                                        </span>
                                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                                    </Link>
                                )}
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-primary to-secondary rounded-2xl p-6 text-white shadow-lg">
                            <h3 className="font-bold text-lg mb-2">Need Help?</h3>
                            <p className="text-white/80 text-sm mb-4">
                                Contact our support team for any issues with your bookings.
                            </p>
                            <button className="w-full py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-bold transition backdrop-blur-sm">
                                Contact Support
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}

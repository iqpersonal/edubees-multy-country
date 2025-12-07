'use client';

import { useState, useEffect } from 'react';
import { BookOpen, Calendar, DollarSign, Users, Star, Clock, CheckCircle, TrendingUp, Shield, Zap, MessageSquare } from 'lucide-react';
import Link from 'next/link';
import { db, auth } from '@/lib/firebase';
import { doc, collection, getDocs, writeBatch, query, where, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

export default function TutorDashboard() {
    // Format: "Mon 09:00"
    const [availability, setAvailability] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [userId, setUserId] = useState<string | null>(null);
    const [userName, setUserName] = useState<string>("Tutor");
    const [bookings, setBookings] = useState<any[]>([]);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                setUserId(user.uid);
                await Promise.all([
                    loadAvailability(user.uid),
                    loadBookings(user.uid),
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
                if (data.name) setUserName(data.name.split(' ')[0]); // First name only
            }
        } catch (error) {
            console.error("Error loading profile:", error);
        }
    };

    const loadBookings = async (uid: string) => {
        try {
            const q = query(
                collection(db, 'bookings'),
                where('tutorId', '==', uid),
                where('status', '==', 'confirmed')
            );
            const snapshot = await getDocs(q);
            const loadedBookings = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            // Sort by startTime
            loadedBookings.sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
            setBookings(loadedBookings);
        } catch (error) {
            console.error("Error loading bookings:", error);
        }
    };

    const loadAvailability = async (uid: string) => {
        try {
            // Load from subcollection 'availability'
            // For MVP, we're storing slots as individual documents. 
            // We need to map them back to "Day Time" format for the UI.
            // Simplified: Query all future slots and map to recurring pattern
            const today = new Date().toISOString();
            const q = query(
                collection(db, 'users', uid, 'availability'),
                where('startTime', '>', today)
            );
            const snapshot = await getDocs(q);
            const slots = snapshot.docs.map(doc => {
                const date = new Date(doc.data().startTime);
                // Get Day Name (Mon, Tue...)
                const day = date.toLocaleDateString('en-US', { weekday: 'short' });
                // Get Time (09:00)
                const time = date.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
                return `${day} ${time}`;
            });
            // Deduplicate
            setAvailability([...new Set(slots)]);
        } catch (error) {
            console.error("Error loading availability:", error);
        }
    };

    const toggleSlot = (slot: string) => {
        if (availability.includes(slot)) {
            setAvailability(availability.filter(s => s !== slot));
        } else {
            setAvailability([...availability, slot]);
        }
    };

    const saveChanges = async () => {
        if (!userId) return;
        setLoading(true);
        try {
            const batch = writeBatch(db);
            const today = new Date();

            // Delete existing future slots first (Simplification for MVP - wipe and recreate)
            // Ideally we check diffs, but for < 100 slots this is okay for a prototype.
            // Note: In production, checking 'isBooked' is crucial before deleting!
            // fetching again to be safe
            const q = query(
                collection(db, 'users', userId, 'availability'),
                where('startTime', '>', today.toISOString())
            );
            const snapshot = await getDocs(q);
            snapshot.docs.forEach(doc => {
                if (!doc.data().isBooked) { // Only delete unbooked slots
                    batch.delete(doc.ref);
                }
            });

            // Create new slots for the next 4 weeks based on pattern
            // Pattern: "Mon 09:00"
            const weeksToGenerate = 4;

            for (let i = 0; i < weeksToGenerate * 7; i++) {
                const date = new Date(today);
                date.setDate(date.getDate() + i);
                const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });

                // Find all times for this dayName
                const timesForDay = availability
                    .filter(s => s.startsWith(dayName))
                    .map(s => s.split(' ')[1]);

                timesForDay.forEach(time => {
                    const [hour, minute] = time.split(':').map(Number);
                    const slotStart = new Date(date);
                    slotStart.setHours(hour, minute, 0, 0);

                    const slotEnd = new Date(slotStart);
                    slotEnd.setHours(hour + 1, minute, 0, 0); // 1 Hour slots

                    const slotId = `${slotStart.toISOString()}_${userId}`;
                    const slotRef = doc(db, 'users', userId, 'availability', slotId);

                    batch.set(slotRef, {
                        startTime: slotStart.toISOString(),
                        endTime: slotEnd.toISOString(),
                        isBooked: false,
                        bookedBy: null,
                        bookingId: null,
                        createdAt: new Date().toISOString()
                    });
                });
            }

            await batch.commit();
            alert('Availability saved for the next 4 weeks!');
        } catch (error) {
            console.error("Error saving availability:", error);
            alert("Failed to save changes.");
        } finally {
            setLoading(false);
        }
    };

    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const times = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

    // Helper to resolve a Date object from either ISO string or "Mon 10:00" format
    const resolveBookingDate = (booking: any) => {
        // Try standard startTime first
        if (booking.startTime) {
            const date = new Date(booking.startTime);
            if (!isNaN(date.getTime())) return date;
        }

        // Fallback: Parse "Mon 10:00" slot string
        if (booking.slot) {
            const parts = booking.slot.split(' ');
            if (parts.length === 2) {
                const [dayName, timeStr] = parts;
                const daysMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                const targetDayIndex = daysMap.indexOf(dayName);

                if (targetDayIndex !== -1) {
                    const now = new Date();
                    const currentDayIndex = now.getDay();

                    let daysToAdd = targetDayIndex - currentDayIndex;
                    if (daysToAdd < 0) daysToAdd += 7;

                    const targetDate = new Date();
                    targetDate.setDate(now.getDate() + daysToAdd);

                    const [hours, minutes] = timeStr.split(':').map(Number);
                    targetDate.setHours(hours, minutes, 0, 0);

                    return targetDate;
                }
            }
        }
        return null;
    };

    if (loading && !availability.length && !bookings.length) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="animate-pulse flex flex-col items-center">
                <div className="w-12 h-12 bg-primary/20 rounded-full mb-4"></div>
                <div className="text-slate-400 font-medium">Loading Dashboard...</div>
            </div>
        </div>
    );

    return (
        <main className="min-h-screen bg-slate-50 font-sans selection:bg-primary/20">
            {/* Navbar */}
            <nav className="w-full h-20 px-8 flex justify-between items-center bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-200/60">
                <Link href="/" className="text-2xl font-bold text-slate-900 flex items-center gap-2 tracking-tight">
                    <div className="w-10 h-10 bg-gradient-to-br from-primary to-emerald-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/20">
                        <BookOpen className="w-6 h-6" />
                    </div>
                    <span>Talimi<span className="text-primary">Tutor</span></span>
                </Link>
                <div className="flex items-center gap-4">
                    <div className="hidden md:flex flex-col items-end mr-2">
                        <span className="text-sm font-bold text-slate-800">Tutor Panel</span>
                        <span className="text-[10px] text-slate-400 font-mono">UID: {userId ? userId.slice(0, 8) + '...' : '...'}</span>
                    </div>
                    <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 font-bold border border-slate-200">
                        {userName ? userName.charAt(0) : 'T'}
                    </div>
                    <button
                        onClick={async () => {
                            await import('firebase/auth').then(mod => mod.signOut(auth));
                            window.location.href = '/login';
                        }}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition"
                        title="Sign Out"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                    </button>
                </div>
            </nav>

            {/* Hero Section */}
            <div className="relative bg-slate-900 pt-16 pb-32 px-4 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-primary/20 pointer-events-none"></div>
                <div className="absolute top-0 right-0 p-20 opacity-10 blur-3xl rounded-full bg-primary pointer-events-none"></div>

                <div className="max-w-7xl mx-auto relative z-10">
                    <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4 tracking-tight">
                        Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">{userName}</span>
                    </h1>
                    <p className="text-slate-400 text-lg max-w-2xl">
                        Manage your schedule, track your earnings, and connect with students all in one place.
                    </p>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 -mt-20 relative z-20 pb-20">
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                    {/* Stat Card 1: Earnings */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col justify-between h-40 group hover:translate-y-[-4px] transition-all duration-300">
                        <div className="flex justify-between items-start">
                            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-300">
                                <DollarSign className="w-6 h-6" />
                            </div>
                            <span className="text-xs font-bold px-2 py-1 bg-emerald-50 text-emerald-700 rounded-full">+12%</span>
                        </div>
                        <div>
                            <p className="text-slate-500 text-sm font-medium mb-1">Total Earnings</p>
                            <h3 className="text-3xl font-bold text-slate-900 flex items-end gap-1">
                                $1,250 <span className="text-sm font-normal text-slate-400 mb-1">USD</span>
                            </h3>
                        </div>
                    </div>

                    {/* Stat Card 2: Profile (Action) */}
                    <Link href="/tutor-profile" className="block">
                        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col justify-between h-40 group hover:translate-y-[-4px] transition-all duration-300 relative overflow-hidden">
                            <div className="absolute right-0 top-0 w-24 h-24 bg-blue-50/50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
                            <div className="flex justify-between items-start relative">
                                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300">
                                    <Users className="w-6 h-6" />
                                </div>
                                <Shield className="w-4 h-4 text-blue-300" />
                            </div>
                            <div className="relative">
                                <p className="text-slate-500 text-sm font-medium mb-1">Public Profile</p>
                                <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2 group-hover:text-blue-600 transition-colors">
                                    Edit Details <TrendingUp className="w-4 h-4" />
                                </h3>
                            </div>
                        </div>
                    </Link>

                    {/* Stat Card 3: Rating (Mock) */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col justify-between h-40 hover:translate-y-[-4px] transition-all duration-300">
                        <div className="flex justify-between items-start">
                            <div className="p-3 bg-yellow-50 text-yellow-600 rounded-xl">
                                <Star className="w-6 h-6 fill-current" />
                            </div>
                            <span className="text-xs font-bold px-2 py-1 bg-slate-100 text-slate-500 rounded-full">4.9/5.0</span>
                        </div>
                        <div>
                            <p className="text-slate-500 text-sm font-medium mb-1">Tutor Rating</p>
                            <h3 className="text-3xl font-bold text-slate-900">
                                4.9 <span className="text-sm font-normal text-slate-400">/ 5</span>
                            </h3>
                        </div>
                    </div>

                    {/* Stat Card 4: Response Time (Mock) */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col justify-between h-40 hover:translate-y-[-4px] transition-all duration-300">
                        <div className="flex justify-between items-start">
                            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                                <Zap className="w-6 h-6" />
                            </div>
                        </div>
                        <div>
                            <p className="text-slate-500 text-sm font-medium mb-1">Response Time</p>
                            <h3 className="text-3xl font-bold text-slate-900">~ 2 hrs</h3>
                        </div>
                    </div>
                </div>

                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Upcoming Classes */}
                    <div className="lg:col-span-2">
                        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                        <Clock className="w-5 h-5 text-primary" /> Upcoming Sessions
                                    </h2>
                                    <p className="text-slate-500 text-xs mt-1">Join your classes 5 minutes before start time.</p>
                                </div>
                                <span className="bg-slate-900 text-white text-xs font-bold px-3 py-1 rounded-full">{bookings.length} Scheduled</span>
                            </div>

                            <div className="p-6">
                                {bookings.length === 0 ? (
                                    <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                                            <Calendar className="w-8 h-8" />
                                        </div>
                                        <p className="text-slate-900 font-bold">No classes booked</p>
                                        <p className="text-slate-500 text-sm">Waiting for students to book a slot.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {bookings.map((booking, idx) => {
                                            const bookingDate = resolveBookingDate(booking);
                                            return (
                                                <div key={booking.id} className="relative group bg-white border border-slate-200 rounded-2xl p-5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 flex flex-col md:flex-row md:items-center gap-6">
                                                    {/* Left: Time & Date (Ticket Style) */}
                                                    <div className="flex-shrink-0 flex md:flex-col items-center gap-3 md:gap-1 pl-2 md:pr-6 md:border-r border-slate-100 min-w-[100px]">
                                                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                                            {bookingDate ? bookingDate.toLocaleDateString('en-US', { month: 'short' }) : 'DATE'}
                                                        </span>
                                                        <span className="text-3xl font-black text-slate-900">
                                                            {bookingDate ? bookingDate.getDate() : '--'}
                                                        </span>
                                                        <span className="text-sm font-bold text-primary">
                                                            {bookingDate ? bookingDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (booking.slot || 'TBD')}
                                                        </span>
                                                    </div>

                                                    {/* Middle: Info */}
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase tracking-wider rounded border border-indigo-100">
                                                                confirmed
                                                            </span>
                                                            {idx === 0 && <span className="px-2 py-0.5 bg-red-50 text-red-600 text-[10px] font-bold uppercase tracking-wider rounded border border-red-100 animate-pulse">Up Next</span>}
                                                        </div>
                                                        <h3 className="font-bold text-slate-900 text-lg mb-1 group-hover:text-primary transition-colors">
                                                            {booking.subject || "General Session"}
                                                        </h3>
                                                        <div className="flex items-center gap-4 text-sm text-slate-500">
                                                            <span className="flex items-center gap-1"><Users className="w-4 h-4" /> Student</span>
                                                            <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                                            <span className="flex items-center gap-1"><MessageSquare className="w-4 h-4" /> Chat Available</span>
                                                        </div>
                                                    </div>

                                                    {/* Right: Action */}
                                                    <div className="flex-shrink-0">
                                                        <Link
                                                            href={`/classroom/${booking.id}`}
                                                            className="w-full md:w-auto px-6 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-primary transition-colors shadow-lg shadow-slate-900/10 flex items-center justify-center gap-2"
                                                        >
                                                            Join Class
                                                        </Link>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Availability Manager */}
                    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 h-fit sticky top-24">
                        <div className="mb-6">
                            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                <Calendar className="w-5 h-5 text-primary" /> Availability
                            </h2>
                            <p className="text-slate-500 text-xs mt-1">
                                Configure your weekly schedule. Changes apply to the next 4 weeks.
                            </p>
                        </div>

                        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                            <div className="grid grid-cols-6 gap-2 text-[10px] font-bold text-slate-400 mb-3 text-center uppercase tracking-wider">
                                <div></div>
                                {days.map(d => <div key={d}>{d}</div>)}
                            </div>

                            <div className="space-y-1.5">
                                {times.map(time => (
                                    <div key={time} className="grid grid-cols-6 gap-2 items-center">
                                        <div className="text-[10px] font-bold text-slate-400 text-right pr-1">{time}</div>
                                        {days.map(day => {
                                            const slotId = `${day} ${time}`;
                                            const isSelected = availability.includes(slotId);
                                            return (
                                                <button
                                                    key={slotId}
                                                    onClick={() => toggleSlot(slotId)}
                                                    className={`aspect-square rounded-lg transition-all duration-200 flex items-center justify-center border ${isSelected
                                                        ? 'bg-primary border-primary text-white shadow-md shadow-primary/20 scale-105'
                                                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-transparent'
                                                        }`}
                                                >
                                                    <CheckCircle className={`w-3 h-3 ${isSelected ? 'block' : 'hidden'}`} />
                                                </button>
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="mt-6">
                            <div className="flex items-center gap-4 mb-6 text-xs text-slate-500 justify-center">
                                <div className="flex items-center gap-2"><span className="w-3 h-3 bg-white border border-slate-200 rounded"></span> Unavailable</div>
                                <div className="flex items-center gap-2"><span className="w-3 h-3 bg-primary rounded"></span> Available</div>
                            </div>
                            <button
                                onClick={saveChanges}
                                disabled={loading}
                                className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 active:scale-95 transition-all shadow-xl shadow-slate-900/10 disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2"
                            >
                                {loading ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        Save Schedule
                                        <CheckCircle className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            {/* Background Decorations */}
            <div className="fixed top-1/3 left-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none -z-10"></div>
            <div className="fixed bottom-0 right-0 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none -z-10"></div>
        </main>
    );
}

'use client';

import { useEffect, useState } from 'react';
import { db, auth } from '@/lib/firebase';
import { doc, getDoc, addDoc, collection } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { ArrowLeft, Star, MapPin, BookOpen, Calendar, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

interface Tutor {
    id: string;
    name: string;
    bio: string;
    subjects: string[];
    hourlyRate: number;
    currency?: string;
    rating: number;
    verified: boolean;
}

export default function TutorDetailPage() {
    const params = useParams();
    const { id } = params;
    const router = useRouter();

    const [tutor, setTutor] = useState<Tutor | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [user, setUser] = useState<any>(null);
    const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
    const [bookingStatus, setBookingStatus] = useState<'idle' | 'processing' | 'success'>('idle');
    const [selectedSubject, setSelectedSubject] = useState<string | null>(null);

    // Mock slots for demonstration
    const availableSlots = [
        "Tomorrow, 10:00 AM",
        "Tomorrow, 2:00 PM",
        "Wednesday, 4:00 PM",
        "Thursday, 11:00 AM"
    ];

    // Helper to convert "Tomorrow, 10:00 AM" to actual ISO Date
    const parseSlotToDate = (slot: string): string => {
        const now = new Date();
        const [dayStr, timeStr] = slot.split(', ');
        let targetDate = new Date();

        if (dayStr === "Tomorrow") {
            targetDate.setDate(now.getDate() + 1);
        } else {
            // Find next occurrence of Day Name (Monday, Tuesday...)
            const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
            const targetDay = days.indexOf(dayStr);
            const currentDay = now.getDay();
            let daysToAdd = targetDay - currentDay;
            if (daysToAdd <= 0) daysToAdd += 7;
            targetDate.setDate(now.getDate() + daysToAdd);
        }

        // Parse Time "10:00 AM"
        const [time, period] = timeStr.trim().split(' ');
        let [hours, minutes] = time.split(':').map(Number);

        if (period === 'PM' && hours !== 12) hours += 12;
        if (period === 'AM' && hours === 12) hours = 0;

        targetDate.setHours(hours, minutes, 0, 0);
        return targetDate.toISOString();
    };

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
        });

        async function fetchTutor() {
            if (!id) return;

            try {
                const docRef = doc(db, 'users', id as string);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    setTutor({ id: docSnap.id, ...docSnap.data() } as Tutor);
                } else {
                    setError("Tutor not found.");
                }
            } catch (err) {
                console.error("Error fetching tutor:", err);
                setError("Failed to load tutor details.");
            } finally {
                setLoading(false);
            }
        }

        fetchTutor();
        return () => unsubscribe();
    }, [id]);

    const handleBook = async () => {
        if (!user) {
            router.push('/login');
            return;
        }

        if (!selectedSlot || !tutor) return;
        if (!selectedSubject && tutor.subjects.length > 0) {
            alert("Please select a subject.");
            return;
        }

        setBookingStatus('processing');
        try {
            const startTimeISO = parseSlotToDate(selectedSlot);

            // Create booking record
            const docRef = await addDoc(collection(db, 'bookings'), {
                studentId: user.uid,
                tutorId: tutor.id,
                tutorName: tutor.name,
                slot: selectedSlot, // Keep readable slot for backup
                startTime: startTimeISO,
                subject: selectedSubject || tutor.subjects[0] || 'General',
                status: 'pending_payment', // Initial status
                price: tutor.hourlyRate,
                currency: tutor.currency || 'USD',
                createdAt: new Date().toISOString()
            });

            setBookingStatus('success');
            // Redirect to payment page
            setTimeout(() => {
                router.push(`/payment/${docRef.id}`);
            }, 1000);

        } catch (err) {
            console.error("Booking error:", err);
            alert("Failed to book session. Please try again.");
            setBookingStatus('idle');
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex justify-center items-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (error || !tutor) {
        return (
            <div className="min-h-screen flex flex-col justify-center items-center bg-slate-50 p-4">
                <div className="text-red-500 mb-4">{error || "Tutor not found"}</div>
                <Link href="/tutors" className="text-primary hover:underline">Back to Tutors</Link>
            </div>
        );
    }

    return (
        <main className="min-h-screen bg-slate-50">
            {/* Navbar */}
            <nav className="w-full py-6 px-8 flex justify-between items-center bg-white sticky top-0 z-50 border-b border-slate-100">
                <div className="flex items-center gap-4">
                    <Link href="/tutors" className="p-2 hover:bg-slate-100 rounded-full transition">
                        <ArrowLeft className="w-6 h-6 text-slate-600" />
                    </Link>
                    <div className="text-2xl font-bold text-primary flex items-center gap-2">
                        <BookOpen className="w-8 h-8" />
                        <span>Talimi Tutors</span>
                    </div>
                </div>
                {user && (
                    <div className="text-sm text-slate-600">
                        Logged in as <span className="font-bold">{user.displayName || user.email}</span>
                    </div>
                )}
            </nav>

            <div className="max-w-5xl mx-auto px-4 py-8 md:px-8 md:py-12">
                <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                    {/* Header / Cover */}
                    <div className="h-48 bg-gradient-to-r from-primary/10 to-secondary/10 relative"></div>

                    <div className="px-8 pb-8">
                        <div className="flex flex-col md:flex-row gap-6 items-start -mt-16">
                            {/* Avatar */}
                            <div className="w-32 h-32 bg-white rounded-2xl p-1 shadow-lg">
                                <div className="w-full h-full bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 font-bold text-4xl">
                                    {tutor.name.charAt(0)}
                                </div>
                            </div>

                            {/* Info */}
                            <div className="flex-1 pt-4 md:pt-16">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <div>
                                        <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
                                            {tutor.name}
                                            {tutor.verified && (
                                                <span className="px-2 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded-full border border-blue-100 align-middle">
                                                    VERIFIED
                                                </span>
                                            )}
                                        </h1>
                                        <div className="flex items-center gap-4 mt-2 text-slate-600">
                                            <div className="flex items-center gap-1 text-yellow-500">
                                                <Star className="w-5 h-5 fill-current" />
                                                <span className="font-bold">{tutor.rating}</span>
                                                <span className="text-slate-400 font-normal">(120 reviews)</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <MapPin className="w-4 h-4" />
                                                <span>Riyadh, KSA</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="text-right">
                                        <div className="text-2xl font-bold text-slate-900">{tutor.hourlyRate} {tutor.currency || 'USD'}</div>
                                        <div className="text-slate-500 text-sm">per hour</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="grid md:grid-cols-3 gap-8 mt-12">
                            {/* Left Column: Bio & Details */}
                            <div className="md:col-span-2 space-y-8">
                                <section>
                                    <h2 className="text-xl font-bold text-slate-900 mb-4">About Me</h2>
                                    <p className="text-slate-600 leading-relaxed">
                                        {tutor.bio}
                                    </p>
                                </section>

                                <section>
                                    <h2 className="text-xl font-bold text-slate-900 mb-4">Subjects</h2>
                                    <div className="flex flex-wrap gap-2">
                                        {tutor.subjects.map((subject) => (
                                            <span key={subject} className="px-4 py-2 bg-slate-50 text-slate-700 font-medium rounded-lg border border-slate-200">
                                                {subject}
                                            </span>
                                        ))}
                                    </div>
                                </section>
                            </div>

                            {/* Right Column: Booking Card */}
                            <div className="md:col-span-1">
                                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-lg sticky top-24">
                                    <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                                        <Calendar className="w-5 h-5 text-primary" />
                                        Book a Session
                                    </h3>

                                    {/* Subject Selection */}
                                    <div className="mb-6">
                                        <p className="text-slate-500 text-sm mb-3">I want to learn:</p>
                                        <div className="flex flex-wrap gap-2">
                                            {tutor.subjects.length > 0 ? (
                                                tutor.subjects.map(subject => (
                                                    <button
                                                        key={subject}
                                                        onClick={() => setSelectedSubject(subject)}
                                                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition border ${selectedSubject === subject
                                                                ? 'bg-primary/10 border-primary text-primary'
                                                                : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100'
                                                            }`}
                                                    >
                                                        {subject}
                                                    </button>
                                                ))
                                            ) : (
                                                <p className="text-sm text-slate-400">General Session</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Slot Selection */}
                                    <div className="mb-6">
                                        <p className="text-slate-500 text-sm mb-3">Select a time:</p>
                                        <div className="space-y-2">
                                            {availableSlots.map((slot) => (
                                                <button
                                                    key={slot}
                                                    onClick={() => setSelectedSlot(slot)}
                                                    className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition border ${selectedSlot === slot
                                                        ? 'bg-primary/10 border-primary text-primary'
                                                        : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100'
                                                        }`}
                                                >
                                                    {slot}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <button
                                        onClick={handleBook}
                                        disabled={!selectedSlot || bookingStatus === 'processing' || bookingStatus === 'success' || (tutor.subjects.length > 0 && !selectedSubject)}
                                        className={`w-full py-3 font-bold rounded-xl transition shadow-lg flex items-center justify-center gap-2 ${bookingStatus === 'success'
                                            ? 'bg-green-500 text-white shadow-green-500/20'
                                            : (!selectedSlot || (tutor.subjects.length > 0 && !selectedSubject))
                                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                                : 'bg-primary text-white hover:bg-primary-dark shadow-primary/20'
                                            }`}
                                    >
                                        {bookingStatus === 'processing' ? (
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        ) : bookingStatus === 'success' ? (
                                            <>
                                                <CheckCircle className="w-5 h-5" /> Confirmed
                                            </>
                                        ) : (
                                            "Book Lesson"
                                        )}
                                    </button>

                                    {!user && (
                                        <p className="text-center text-xs text-red-400 mt-2">
                                            You need to log in to book.
                                        </p>
                                    )}

                                    <p className="text-center text-xs text-slate-400 mt-4">
                                        Free cancellation up to 24 hours before.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}

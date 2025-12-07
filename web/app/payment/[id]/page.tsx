'use client';

import { useEffect, useState } from 'react';
import { db, auth } from '@/lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { useRouter, useParams } from 'next/navigation';
import { BookOpen, CreditCard, Lock, CheckCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface Booking {
    id: string;
    tutorName: string;
    slot: string;
    price: number;
    currency: string;
    status: string;
}

export default function PaymentPage() {
    const params = useParams();
    const { id } = params;
    const router = useRouter();
    const [booking, setBooking] = useState<Booking | null>(null);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.push('/login');
                return;
            }

            if (!id) return;

            try {
                const docRef = doc(db, 'bookings', id as string);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    setBooking({ id: docSnap.id, ...docSnap.data() } as Booking);
                } else {
                    setError("Booking not found.");
                }
            } catch (err) {
                console.error("Error fetching booking:", err);
                setError("Failed to load booking details.");
            } finally {
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, [id, router]);

    const handlePayment = async () => {
        if (!booking) return;

        setProcessing(true);
        try {
            // Simulate payment delay
            await new Promise(resolve => setTimeout(resolve, 2000));

            // Update booking status
            await updateDoc(doc(db, 'bookings', booking.id), {
                status: 'confirmed',
                paidAt: new Date().toISOString()
            });

            // Redirect to dashboard
            router.push('/dashboard');
        } catch (err) {
            console.error("Payment error:", err);
            alert("Payment failed. Please try again.");
            setProcessing(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex justify-center items-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (error || !booking) {
        return (
            <div className="min-h-screen flex flex-col justify-center items-center bg-slate-50 p-4">
                <div className="text-red-500 mb-4">{error || "Booking not found"}</div>
                <Link href="/dashboard" className="text-primary hover:underline">Go to Dashboard</Link>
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
                <div className="flex items-center gap-2 text-slate-500 text-sm">
                    <Lock className="w-4 h-4" /> Secure Checkout
                </div>
            </nav>

            <div className="max-w-xl mx-auto px-4 py-12">
                <Link href="/dashboard" className="inline-flex items-center gap-2 text-slate-500 hover:text-primary mb-8 transition">
                    <ArrowLeft className="w-4 h-4" /> Cancel Payment
                </Link>

                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                    <div className="p-8 border-b border-slate-100">
                        <h1 className="text-2xl font-bold text-slate-900 mb-2">Complete your booking</h1>
                        <p className="text-slate-500">You are just one step away from your session.</p>
                    </div>

                    <div className="p-8 space-y-6">
                        {/* Summary */}
                        <div className="bg-slate-50 rounded-xl p-6 space-y-4">
                            <div className="flex justify-between items-center">
                                <span className="text-slate-600">Tutor</span>
                                <span className="font-bold text-slate-900">{booking.tutorName}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-600">Time</span>
                                <span className="font-bold text-slate-900">{booking.slot}</span>
                            </div>
                            <div className="h-px bg-slate-200 my-2"></div>
                            <div className="flex justify-between items-center text-lg">
                                <span className="font-bold text-slate-900">Total</span>
                                <span className="font-bold text-primary">{booking.price} {booking.currency}</span>
                            </div>
                        </div>

                        {/* Payment Method (Mock) */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-3">Payment Method</label>
                            <div className="border border-primary bg-primary/5 rounded-xl p-4 flex items-center gap-4 cursor-pointer">
                                <div className="w-10 h-10 bg-white rounded-lg border border-slate-200 flex items-center justify-center text-slate-600">
                                    <CreditCard className="w-6 h-6" />
                                </div>
                                <div>
                                    <p className="font-bold text-slate-900">Credit Card (Mock)</p>
                                    <p className="text-xs text-slate-500">No real charge will be made</p>
                                </div>
                                <div className="ml-auto">
                                    <CheckCircle className="w-6 h-6 text-primary" />
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={handlePayment}
                            disabled={processing}
                            className="w-full py-4 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition shadow-lg shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {processing ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    Processing...
                                </>
                            ) : (
                                <>
                                    Pay {booking.price} {booking.currency}
                                </>
                            )}
                        </button>

                        <p className="text-center text-xs text-slate-400">
                            By clicking Pay, you agree to our Terms of Service.
                        </p>
                    </div>
                </div>
            </div>
        </main>
    );
}

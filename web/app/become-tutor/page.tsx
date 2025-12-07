'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, updateDoc, getDoc, setDoc } from 'firebase/firestore';
import { Award, CheckCircle, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function BecomeTutorPage() {
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [registering, setRegistering] = useState(false);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setUser(currentUser);
            setLoading(false);

            if (currentUser) {
                // Check if already a tutor
                const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
                if (userDoc.exists() && userDoc.data().role === 'tutor') {
                    router.push('/tutor-dashboard');
                }
            }
        });
        return () => unsubscribe();
    }, [router]);

    const handleRegister = async () => {
        if (!user) {
            router.push('/login?redirect=/become-tutor');
            return;
        }

        setRegistering(true);
        try {
            const userRef = doc(db, 'users', user.uid);
            await setDoc(userRef, {
                role: 'tutor',
                subjects: ['Math', 'Physics'], // Default subjects for demo
                bio: 'Passionate educator ready to help students succeed.',
                hourlyRate: 150,
                rating: 5.0,
                reviewCount: 0,
                updatedAt: new Date().toISOString()
            }, { merge: true });

            alert('Congratulations! You are now a tutor.');
            router.push('/tutor-dashboard');
        } catch (error) {
            console.error("Error registering as tutor:", error);
            alert("Failed to register. Please try again.");
        } finally {
            setRegistering(false);
        }
    };

    if (loading) return <div className="p-20 text-center">Loading...</div>;

    return (
        <main className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl border border-slate-100 text-center">
                <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center text-primary mx-auto mb-6">
                    <Award className="w-10 h-10" />
                </div>

                <h1 className="text-3xl font-bold text-slate-900 mb-4">Become a Talimi Tutor</h1>
                <p className="text-slate-600 mb-8">
                    Join our community of expert educators. Share your knowledge and earn while helping students achieve their goals.
                </p>

                <div className="space-y-4 mb-8 text-left">
                    {[
                        "Set your own flexible schedule",
                        "Teach subjects you are passionate about",
                        "Earn competitive hourly rates",
                        "Connect with eager students"
                    ].map((item, i) => (
                        <div key={i} className="flex items-center gap-3 text-slate-700">
                            <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />
                            <span>{item}</span>
                        </div>
                    ))}
                </div>

                {user ? (
                    <button
                        onClick={handleRegister}
                        disabled={registering}
                        className="w-full py-4 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition shadow-lg shadow-primary/30 flex items-center justify-center gap-2"
                    >
                        {registering ? 'Registering...' : 'Register as Tutor'}
                        {!registering && <ArrowRight className="w-5 h-5" />}
                    </button>
                ) : (
                    <Link href="/login?redirect=/become-tutor">
                        <button className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition shadow-lg flex items-center justify-center gap-2">
                            Log In to Start
                            <ArrowRight className="w-5 h-5" />
                        </button>
                    </Link>
                )}

                <p className="mt-6 text-xs text-slate-400">
                    By registering, you agree to our Tutor Terms of Service.
                </p>
            </div>
        </main>
    );
}

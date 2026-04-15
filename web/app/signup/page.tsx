'use client';

import { useState } from 'react';
import { createUserWithEmailAndPassword, updateProfile, AuthErrorCodes } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { Mail, Lock, User, ArrowRight, ArrowLeft, AlertCircle } from 'lucide-react';
import Link from 'next/link';

function getAuthErrorMessage(error: any): string {
    const code = error?.code || '';
    switch (code) {
        case 'auth/email-already-in-use':
            return 'This email is already registered. Please log in instead.';
        case 'auth/invalid-email':
            return 'Please enter a valid email address.';
        case 'auth/weak-password':
            return 'Password is too weak. Use at least 6 characters.';
        case 'auth/operation-not-allowed':
            return 'Email/password sign-up is not enabled. Please contact support.';
        case 'auth/network-request-failed':
            return 'Network error. Please check your connection and try again.';
        case 'auth/too-many-requests':
            return 'Too many attempts. Please wait a moment and try again.';
        case 'auth/invalid-password':
            return 'Password must be at least 6 characters.';
        default:
            return 'Failed to create account. Please try again.';
    }
}

export default function SignupPage() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<'student' | 'teacher'>('student');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        if (!name.trim()) {
            setError('Please enter your name.');
            setLoading(false);
            return;
        }

        if (password.length < 6) {
            setError('Password must be at least 6 characters.');
            setLoading(false);
            return;
        }

        try {
            // 1. Create Auth User
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // 2. Update Profile Name
            await updateProfile(user, { displayName: name });

            // 3. Create Firestore Document
            await setDoc(doc(db, 'users', user.uid), {
                uid: user.uid,
                name: name.trim(),
                email: email.trim().toLowerCase(),
                role: role,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            });

            // 4. Redirect based on role
            if (role === 'teacher') {
                router.push('/dashboard');
            } else {
                router.push('/dashboard');
            }
        } catch (err: any) {
            setError(getAuthErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4 py-8">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-slate-100">
                <div className="flex flex-col items-center mb-8">
                    <div className="w-20 h-20 relative mb-4">
                        <div className="w-full h-full bg-accent-light/30 rounded-full flex items-center justify-center text-primary-dark font-bold text-3xl">T</div>
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900">Create Account</h1>
                    <p className="text-slate-500">Join EduBees today</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200 flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="font-medium">{error}</p>
                            {error.includes('already registered') && (
                                <Link href="/login" className="text-red-600 underline font-semibold mt-1 inline-block">
                                    Go to Login
                                </Link>
                            )}
                        </div>
                    </div>
                )}

                <form onSubmit={handleSignup} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">I want to...</label>
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                type="button"
                                onClick={() => setRole('student')}
                                className={'p-4 rounded-xl border flex flex-col items-center gap-2 transition ' + (role === 'student'
                                    ? 'border-secondary bg-accent-light/20 text-primary-dark ring-2 ring-secondary/20'
                                    : 'border-slate-200 hover:border-slate-300 text-slate-500'
                                )}
                            >
                                <div className={'p-2 rounded-full ' + (role === 'student' ? 'bg-accent-light/30' : 'bg-slate-100')}>
                                    <User className="w-5 h-5" />
                                </div>
                                <span className="font-bold text-sm">Learn</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setRole('teacher')}
                                className={'p-4 rounded-xl border flex flex-col items-center gap-2 transition ' + (role === 'teacher'
                                    ? 'border-violet-500 bg-violet-50 text-violet-700 ring-2 ring-violet-500/20'
                                    : 'border-slate-200 hover:border-slate-300 text-slate-500'
                                )}
                            >
                                <div className={'p-2 rounded-full ' + (role === 'teacher' ? 'bg-violet-100' : 'bg-slate-100')}>
                                    <User className="w-5 h-5" />
                                </div>
                                <span className="font-bold text-sm">Teach</span>
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                        <div className="relative">
                            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input
                                type="text"
                                required
                                value={name}
                                onChange={(e) => { setName(e.target.value); setError(null); }}
                                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition"
                                placeholder="John Doe"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => { setEmail(e.target.value); setError(null); }}
                                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition"
                                placeholder="name@example.com"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => { setPassword(e.target.value); setError(null); }}
                                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition"
                                placeholder="Min. 6 characters"
                                minLength={6}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-secondary text-white font-bold rounded-xl hover:bg-accent-dark transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-secondary/20 mt-2"
                    >
                        {loading ? 'Creating Account...' : 'Sign Up'}
                        {!loading && <ArrowRight className="w-5 h-5" />}
                    </button>
                </form>

                <div className="mt-8 text-center space-y-4">
                    <p className="text-sm text-slate-500">
                        Already have an account?{' '}
                        <Link href="/login" className="font-bold text-secondary hover:text-primary-dark">Log In</Link>
                    </p>
                    <Link href="/en" className="text-sm text-slate-400 hover:text-slate-600 flex items-center justify-center gap-1 transition">
                        <ArrowLeft className="w-4 h-4" /> Back to Home
                    </Link>
                </div>
            </div>
        </main>
    );
}
'use client';

import { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { Mail, Lock, ArrowRight, ArrowLeft } from 'lucide-react';
import Image from "next/image";
import Link from 'next/link';
import { useTranslations } from 'next-intl';

export default function LoginPage() {
    const t = useTranslations('Auth');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);

            // Check user role for redirect
            const userDoc = await import('firebase/firestore').then(mod => mod.getDoc(mod.doc(db, 'users', userCredential.user.uid)));
            let targetRoute = '/dashboard'; // Default to student dashboard

            if (userDoc.exists()) {
                const userData = userDoc.data();
                if (userData.role === 'tutor') {
                    targetRoute = '/tutor-dashboard';
                } else if (userData.role === 'school-admin') {
                    targetRoute = '/admin';
                }
            }

            router.push(targetRoute);
        } catch (err: any) {
            console.error("Login Error:", err);
            if (err.code === 'auth/invalid-credential') {
                setError(t('errors.invalidCredential'));
            } else if (err.code === 'auth/user-not-found') {
                setError(t('errors.userNotFound'));
            } else if (err.code === 'auth/wrong-password') {
                setError(t('errors.wrongPassword'));
            } else {
                setError(t('errors.generic'));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-slate-100">
                <div className="flex flex-col items-center mb-8">
                    <div className="w-24 h-24 relative mb-4">
                        <Image
                            src="/logo.png"
                            alt="Talimi Logo"
                            fill
                            className="object-contain"
                        />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900">{t('loginTitle')}</h1>
                    <p className="text-slate-500">{t('loginSubtitle')}</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 flex items-center justify-center">
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">{t('emailLabel')}</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition"
                                placeholder={t('emailPlaceholder')}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">{t('passwordLabel')}</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition"
                                placeholder={t('passwordPlaceholder')}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/20 mt-2"
                    >
                        {loading ? t('signingInButton') : t('signInButton')}
                        {!loading && <ArrowRight className="w-5 h-5 rtl:rotate-180" />}
                    </button>
                </form>

                <div className="mt-8 text-center space-y-4">
                    <p className="text-sm text-slate-500">
                        {t('noAccount')}{' '}
                        <Link href="/signup" className="font-bold text-primary hover:text-primary-dark">{t('signUpLink')}</Link>
                    </p>
                    <Link href="/" className="text-sm text-slate-400 hover:text-slate-600 flex items-center justify-center gap-1 transition">
                        <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> {t('backToHome')}
                    </Link>
                </div>
            </div>
        </main>
    );
}

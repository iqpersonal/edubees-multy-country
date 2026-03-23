'use client';

import Image from "next/image";
import Link from "next/link";
import { User, Globe } from "lucide-react";
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";

interface NavbarProps {
    transparent?: boolean;
}

export default function Navbar({ transparent = false }: NavbarProps) {
    const t = useTranslations('HomePage');
    const locale = useLocale();
    const router = useRouter();
    const pathname = usePathname();
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        try {
            const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
                setUser(currentUser);
                setLoading(false);
            });
            return () => unsubscribe();
        } catch (error) {
            // Firebase not configured yet - allow app to work without auth
            setLoading(false);
        }
    }, []);

    const handleLogout = async () => {
        try {
            await signOut(auth);
        } catch (error) {
            // Ignore logout errors
        }
    };

    const toggleLanguage = () => {
        const newLocale = locale === 'en' ? 'ar' : 'en';
        const segments = pathname.split('/');
        // segments[1] should be locale
        if (segments[1] === 'en' || segments[1] === 'ar') {
            segments[1] = newLocale;
        } else {
            segments.splice(1, 0, newLocale);
        }
        const newPath = segments.join('/');
        router.push(newPath);
    };

    return (
        <nav className={`w-full py-6 px-8 flex justify-between items-center z-50 transition-all ${transparent ? 'absolute top-0 bg-transparent' : 'bg-white/80 backdrop-blur-md sticky top-0 border-b border-slate-100'}`}>
            <Link href={`/${locale}`} className="text-2xl font-bold text-primary flex items-center gap-2">
                <div className="relative w-10 h-10">
                    <Image
                        src="/logo.png"
                        alt="Talimi Logo"
                        fill
                        className="object-contain"
                    />
                </div>
                <span>{t('welcome')}</span>
            </Link>
            <div className="hidden md:flex gap-8 font-medium text-slate-600">
                <Link href={`/${locale}/tutors`} className="hover:text-primary transition">{t('nav.findTutors')}</Link>
                <Link href={`/${locale}/courses`} className="hover:text-primary transition">{t('nav.courses')}</Link>
                <Link href={`/${locale}/privacy`} className="hover:text-primary transition">{t('nav.qudratPrep')}</Link>
                <Link href={`/${locale}/become-tutor`} className="hover:text-primary transition">{t('nav.becomeTutor')}</Link>
            </div>
            <div className="flex gap-4 items-center">
                <button
                    onClick={toggleLanguage}
                    className="p-2 rounded-full hover:bg-slate-100 transition text-slate-600 flex items-center gap-1"
                >
                    <Globe className="w-5 h-5" />
                    <span className="text-sm font-semibold uppercase">{locale}</span>
                </button>

                {loading ? (
                    <div className="w-8 h-8 rounded-full bg-slate-100 animate-pulse"></div>
                ) : user ? (
                    <div className="flex items-center gap-4">
                        <Link href={`/${locale}/dashboard`} className="flex items-center gap-2 text-slate-700 font-medium hover:text-primary transition">
                            <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                                <User className="w-4 h-4" />
                            </div>
                            <span className="hidden sm:inline">{user.isAnonymous ? t('nav.guest') : user.phoneNumber || t('nav.user')}</span>
                        </Link>
                        <button
                            onClick={handleLogout}
                            className="px-4 py-2 text-sm rounded-full border border-slate-200 hover:bg-slate-50 transition"
                        >
                            {t('nav.logout')}
                        </button>
                    </div>
                ) : (
                    <>
                        <Link href={`/${locale}/login`} className="px-6 py-2 rounded-full border border-slate-200 hover:border-primary hover:text-primary transition no-underline text-slate-700 font-medium">
                            {t('nav.login')}
                        </Link>
                        <Link href={`/${locale}/signup`} className="px-6 py-2 rounded-full bg-primary text-white hover:bg-primary-dark transition shadow-lg shadow-primary/30 no-underline font-medium">
                            {t('nav.signup')}
                        </Link>
                    </>
                )}
            </div>
        </nav>
    );
}
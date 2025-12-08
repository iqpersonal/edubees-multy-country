'use client';

import Image from "next/image";
import { BookOpen, Video, Award, ArrowLeft, User, Globe } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname } from 'next/navigation';

export default function Home() {
    const t = useTranslations('HomePage');
    const locale = useLocale();
    const router = useRouter();
    const pathname = usePathname();
    const [isPending, startTransition] = useTransition();

    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const handleLogout = async () => {
        await signOut(auth);
    };

    const toggleLanguage = () => {
        const newLocale = locale === 'en' ? 'ar' : 'en';
        // Construct new path: replace /en with /ar or prepend /ar if missing (though middleware handles that).
        const segments = pathname.split('/');
        // segments[1] should be locale
        if (segments[1] === 'en' || segments[1] === 'ar') {
            segments[1] = newLocale;
        } else {
            segments.splice(1, 0, newLocale); // Prepend if missing (shouldn't happen with middleware)
        }
        const newPath = segments.join('/');
        router.push(newPath);
    };

    return (
        <main className="min-h-screen flex flex-col">
            {/* Navbar */}
            <nav className="w-full py-6 px-8 flex justify-between items-center bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-100">
                <div className="text-2xl font-bold text-primary flex items-center gap-2">
                    <div className="relative w-10 h-10">
                        <Image
                            src="/logo.png"
                            alt="Talimi Logo"
                            fill
                            className="object-contain"
                        />
                    </div>
                    <span>{t('welcome')}</span>
                </div>
                <div className="hidden md:flex gap-8 font-medium text-slate-600">
                    <Link href={`/${locale}/tutors`} className="hover:text-primary transition">{t('nav.findTutors')}</Link>
                    <a href="#" className="hover:text-primary transition">{t('nav.courses')}</a>
                    <a href="#" className="hover:text-primary transition">{t('nav.qudratPrep')}</a>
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
                            <Link href={`/${locale}/login`}>
                                <button className="px-6 py-2 rounded-full border border-slate-200 hover:border-primary hover:text-primary transition">
                                    {t('nav.login')}
                                </button>
                            </Link>
                            <Link href={`/${locale}/login`}>
                                <button className="px-6 py-2 rounded-full bg-primary text-white hover:bg-primary-dark transition shadow-lg shadow-primary/30">
                                    {t('nav.signup')}
                                </button>
                            </Link>
                        </>
                    )}
                </div>
            </nav>

            {/* Hero Section */}
            <section className="flex-1 flex flex-col md:flex-row items-center justify-center px-8 py-20 bg-gradient-to-br from-slate-50 to-slate-100 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none">
                    {/* Abstract Pattern Placeholder */}
                    <div className="w-96 h-96 bg-primary rounded-full blur-3xl absolute -top-20 -left-20"></div>
                    <div className="w-96 h-96 bg-secondary rounded-full blur-3xl absolute bottom-0 right-0"></div>
                </div>

                <div className="md:w-1/2 z-10 space-y-8 text-center md:text-right rtl:text-right ltr:text-left">
                    <div className="inline-block px-4 py-1 rounded-full bg-primary/10 text-primary text-sm font-semibold mb-4 border border-primary/20">
                        {t('hero.badge')}
                    </div>
                    <h1 className="text-5xl md:text-7xl font-bold leading-tight text-slate-900">
                        {t('hero.titleStart')} <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">{t('hero.titleHighlight')}</span>
                    </h1>
                    <p className="text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto md:mx-0">
                        {t('hero.description')}
                    </p>

                    <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start rtl:flex-row-reverse">
                        <button className="px-8 py-4 rounded-xl bg-primary text-white text-lg font-bold hover:bg-primary-dark transition shadow-xl shadow-primary/20 flex items-center justify-center gap-2">
                            {t('hero.bookTrial')} <ArrowLeft className="w-5 h-5 rotate-180 rtl:rotate-0" />
                        </button>
                        <button className="px-8 py-4 rounded-xl bg-white text-slate-700 text-lg font-bold border border-slate-200 hover:bg-slate-50 transition flex items-center justify-center gap-2">
                            <Video className="w-5 h-5" /> {t('hero.watchDemo')}
                        </button>
                    </div>

                    <div className="pt-8 flex items-center justify-center md:justify-start gap-8 text-slate-400">
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-2xl text-slate-800">10k+</span> {t('hero.students')}
                        </div>
                        <div className="w-px h-8 bg-slate-200"></div>
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-2xl text-slate-800">500+</span> {t('hero.tutors')}
                        </div>
                        <div className="w-px h-8 bg-slate-200"></div>
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-2xl text-slate-800">4.9</span> {t('hero.rating')}
                        </div>
                    </div>
                </div>

                <div className="md:w-1/2 mt-12 md:mt-0 relative z-10 flex justify-center">
                    {/* Mockup Placeholder */}
                    <div className="relative w-[350px] h-[700px] bg-slate-900 rounded-[3rem] border-8 border-slate-900 shadow-2xl overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-full bg-white flex flex-col relative">
                            <Image
                                src="/mobile-app-mockup.png"
                                alt="Talimi App Interface"
                                fill
                                className="object-cover"
                                priority
                            />
                            {/* Floating Elements */}
                            <div className="absolute top-20 -left-12 bg-white p-4 rounded-2xl shadow-xl flex items-center gap-3 animate-bounce duration-[3000ms] z-10">
                                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-600">
                                    <Award className="w-6 h-6" />
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500">{t('hero.mockup.qudratScore')}</p>
                                    <p className="font-bold text-slate-800">98/100</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Grid */}
            <section className="py-20 px-8 bg-white">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold text-slate-900 mb-4">{t('features.title')}</h2>
                        <p className="text-slate-600">{t('features.subtitle')}</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {[
                            { title: t('features.verifiedTutors.title'), desc: t('features.verifiedTutors.desc'), icon: Award },
                            { title: t('features.interactiveClasses.title'), desc: t('features.interactiveClasses.desc'), icon: Video },
                            { title: t('features.homeworkHelper.title'), desc: t('features.homeworkHelper.desc'), icon: BookOpen },
                        ].map((feature, i) => (
                            <div key={i} className="p-8 rounded-2xl bg-slate-50 border border-slate-100 hover:border-primary/30 hover:shadow-lg transition group">
                                <div className="w-14 h-14 bg-white rounded-xl shadow-sm flex items-center justify-center text-primary mb-6 group-hover:scale-110 transition">
                                    <feature.icon className="w-7 h-7" />
                                </div>
                                <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
                                <p className="text-slate-600 leading-relaxed">{feature.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </main>
    );
}

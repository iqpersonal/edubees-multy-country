'use client';

import { useEffect, useState } from 'react';
import Link from "next/link";
import { Video, PlayCircle, Users, UserCheck, BookOpen, GraduationCap, ArrowRight, CheckCircle, Star } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface FeaturedCourse {
    id: string;
    title: string;
    subject: string;
    board: string;
    standard: string;
    type: 'live' | 'recorded' | 'hybrid';
    mode: 'one-on-one' | 'batch';
    enrolledCount: number;
    price: number;
    currency: string;
    teacherName: string;
    videos?: { title: string; url: string; fileName: string; size: number; isFree: boolean }[];
}

export default function Home() {
    const [featuredCourse, setFeaturedCourse] = useState<FeaturedCourse | null>(null);
    const [previewVideo, setPreviewVideo] = useState<string | null>(null);

    useEffect(() => {
        const fetchFeatured = async () => {
            try {
                const q = query(
                    collection(db, 'classes'),
                    where('status', 'in', ['scheduled', 'live']),
                    orderBy('createdAt', 'desc'),
                    limit(10)
                );
                const snapshot = await getDocs(q);
                if (snapshot.empty) return;

                const courses = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FeaturedCourse));
                const picked = courses[Math.floor(Math.random() * courses.length)];
                setFeaturedCourse(picked);

                const freeVideo = picked.videos?.find(v => v.isFree);
                if (freeVideo) setPreviewVideo(freeVideo.url);
            } catch {
                // Silently fall back to static card
            }
        };
        fetchFeatured();
    }, []);

    const typeColors: Record<string, string> = {
        live: 'bg-accent-light/20 text-primary-dark',
        recorded: 'bg-blue-50 text-blue-700',
        hybrid: 'bg-violet-50 text-violet-700',
    };

    const modeColors: Record<string, string> = {
        'one-on-one': 'bg-teal-50 text-teal-700',
        batch: 'bg-blue-50 text-blue-700',
    };

    return (
        <main className="min-h-screen flex flex-col">
            <Navbar />

            {/* Hero Section */}
            <section className="flex-1 flex flex-col md:flex-row items-center justify-center px-8 py-20 bg-gradient-to-br from-amber-50 via-white to-blue-50 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none">
                    <div className="w-96 h-96 bg-accent-light/200 rounded-full blur-3xl absolute -top-20 -left-20"></div>
                    <div className="w-96 h-96 bg-teal-500 rounded-full blur-3xl absolute bottom-0 right-0"></div>
                </div>

                <div className="md:w-1/2 z-10 space-y-8 text-center md:text-left">
                    <div className="inline-block px-4 py-1 rounded-full bg-accent-light/30 text-primary-dark text-sm font-semibold mb-4 border border-accent-light">
                        CBSE &amp; Kerala State Board
                    </div>
                    <h1 className="text-5xl md:text-7xl font-bold leading-tight text-slate-900">
                        Learn Better, Score <span className="text-transparent bg-clip-text bg-gradient-to-r from-secondary to-blue-500">Higher</span>
                    </h1>
                    <p className="text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto md:mx-0">
                        Expert tuition for CBSE and Kerala State Board syllabus. Live &amp; recorded courses, one-on-one sessions, and batch learning — all from verified teachers.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
                        <Link href="/signup" className="px-8 py-4 rounded-xl bg-secondary text-white text-lg font-bold hover:bg-accent-dark transition shadow-xl shadow-secondary/20 flex items-center justify-center gap-2 no-underline">
                            Start Learning <ArrowRight className="w-5 h-5" />
                        </Link>
                        <Link href="/courses" className="px-8 py-4 rounded-xl bg-white text-slate-700 text-lg font-bold border border-slate-200 hover:bg-slate-50 transition flex items-center justify-center gap-2 no-underline">
                            <PlayCircle className="w-5 h-5" /> Browse Courses
                        </Link>
                    </div>

                    <div className="pt-8 flex items-center justify-center md:justify-start gap-8 text-slate-400">
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-2xl text-slate-800">5k+</span> Students
                        </div>
                        <div className="w-px h-8 bg-slate-200"></div>
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-2xl text-slate-800">200+</span> Teachers
                        </div>
                        <div className="w-px h-8 bg-slate-200"></div>
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-2xl text-slate-800">4.8</span> Rating
                        </div>
                    </div>
                </div>

                <div className="md:w-1/2 mt-12 md:mt-0 relative z-10 flex justify-center">
                    <Link href={featuredCourse ? `/courses/${featuredCourse.id}` : '/courses'} className="no-underline">
                        <div className="relative w-[500px] h-auto min-h-[420px]">
                            <div className="absolute top-0 left-0 w-full bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
                                <div className="bg-secondary px-6 py-4 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        {featuredCourse ? (
                                            <>
                                                <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
                                                <span className="text-white text-sm font-medium">Featured Course</span>
                                            </>
                                        ) : (
                                            <>
                                                <div className="w-3 h-3 bg-red-400 rounded-full animate-pulse"></div>
                                                <span className="text-white text-sm font-medium">Live Now</span>
                                            </>
                                        )}
                                    </div>
                                    <span className="text-accent-light text-sm">{featuredCourse?.subject || 'Mathematics'}</span>
                                </div>
                                <div className="p-7 space-y-5">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 bg-accent-light/30 rounded-full flex items-center justify-center text-secondary">
                                            <GraduationCap className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <p className="font-semibold text-lg text-slate-800">{featuredCourse?.title || 'Algebra II: Quadratic Equations'}</p>
                                            <p className="text-sm text-slate-500">
                                                {featuredCourse ? `Class ${featuredCourse.standard} \u00B7 ${featuredCourse.board}` : 'Class 10 \u00B7 CBSE'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {featuredCourse ? (
                                            <>
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${typeColors[featuredCourse.type] || 'bg-slate-50 text-slate-700'}`}>{featuredCourse.type}</span>
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${modeColors[featuredCourse.mode] || 'bg-slate-50 text-slate-700'}`}>{featuredCourse.mode === 'one-on-one' ? '1-on-1' : featuredCourse.mode}</span>
                                                {featuredCourse.enrolledCount > 0 && (
                                                    <span className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-medium">{featuredCourse.enrolledCount} Students</span>
                                                )}
                                                <span className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-xs font-medium">{"\u20B9"}{featuredCourse.price}</span>
                                            </>
                                        ) : (
                                            <>
                                                <span className="px-3 py-1 bg-accent-light/20 text-primary-dark rounded-full text-xs font-medium">Live</span>
                                                <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">Batch</span>
                                                <span className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-medium">12 Students</span>
                                            </>
                                        )}
                                    </div>
                                    <div className="h-52 bg-slate-50 rounded-xl flex items-center justify-center overflow-hidden">
                                        {previewVideo ? (
                                            <video
                                                src={previewVideo}
                                                className="w-full h-full object-cover rounded-xl"
                                                muted
                                                autoPlay
                                                loop
                                                playsInline
                                                preload="metadata"
                                            />
                                        ) : (
                                            <div className="flex flex-col items-center gap-2">
                                                <Video className="w-12 h-12 text-slate-300" />
                                                {featuredCourse && <span className="text-xs text-slate-400">Preview coming soon</span>}
                                            </div>
                                        )}
                                    </div>
                                    {featuredCourse?.teacherName && (
                                        <p className="text-xs text-slate-400">by {featuredCourse.teacherName}</p>
                                    )}
                                </div>
                            </div>
                            <div className="absolute -bottom-4 -left-6 bg-white px-4 py-2 rounded-xl shadow-lg border border-slate-100 flex items-center gap-2 z-10">
                                <BookOpen className="w-4 h-4 text-teal-600" />
                                <span className="text-sm font-semibold text-slate-700">{featuredCourse?.board || 'Kerala Board'}</span>
                            </div>
                        </div>
                    </Link>
                </div>
            </section>

            {/* Features Grid */}
            <section className="py-20 px-8 bg-white">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold text-slate-900 mb-4">Everything You Need to Excel</h2>
                        <p className="text-slate-600">From CBSE to Kerala State Board — Classes 6 to 12</p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {[
                            { title: "Live Interactive Courses", desc: "Attend real-time courses with HD video, interactive whiteboard, and instant doubt-clearing.", icon: Video, color: 'amber' },
                            { title: "Recorded Lectures", desc: "Missed a class? Revisit recorded lectures anytime, anywhere at your own pace.", icon: PlayCircle, color: 'blue' },
                            { title: "One-on-One Tutoring", desc: "Get personalised attention from expert teachers tailored to your learning style and pace.", icon: UserCheck, color: 'violet' },
                            { title: "Batch Courses", desc: "Learn with peers in affordable batch sessions. Collaborative learning with expert guidance.", icon: Users, color: 'amber' },
                        ].map((feature, i) => (
                            <div key={i} className="p-8 rounded-2xl bg-slate-50 border border-slate-100 hover:border-accent-light hover:shadow-lg transition group">
                                <div className="w-14 h-14 bg-white rounded-xl shadow-sm flex items-center justify-center text-secondary mb-6 group-hover:scale-110 transition">
                                    <feature.icon className="w-7 h-7" />
                                </div>
                                <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
                                <p className="text-slate-600 leading-relaxed">{feature.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Syllabus Boards */}
            <section className="py-20 px-8 bg-gradient-to-br from-slate-50 to-white">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold text-slate-900 mb-4">Syllabus We Cover</h2>
                        <p className="text-slate-600">Comprehensive coverage across boards and standards</p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-8">
                        <div className="p-8 rounded-2xl bg-white border-2 border-accent-light/50 hover:border-accent-light transition shadow-sm">
                            <div className="flex items-center gap-4 mb-4">
                                <div className="w-14 h-14 bg-accent-light/30 rounded-xl flex items-center justify-center">
                                    <GraduationCap className="w-7 h-7 text-secondary" />
                                </div>
                                <h3 className="text-2xl font-bold text-slate-900">CBSE</h3>
                            </div>
                            <p className="text-slate-600 leading-relaxed">Central Board of Secondary Education — Classes 6 to 12, all major subjects including Maths, Science, English, Social Science, and more.</p>
                        </div>
                        <div className="p-8 rounded-2xl bg-white border-2 border-teal-100 hover:border-teal-300 transition shadow-sm">
                            <div className="flex items-center gap-4 mb-4">
                                <div className="w-14 h-14 bg-teal-100 rounded-xl flex items-center justify-center">
                                    <BookOpen className="w-7 h-7 text-teal-600" />
                                </div>
                                <h3 className="text-2xl font-bold text-slate-900">Kerala State Board</h3>
                            </div>
                            <p className="text-slate-600 leading-relaxed">Kerala Board of Public Examinations — Classes 6 to 12, covering all subjects with focus on SSLC and Plus Two preparation.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* How It Works */}
            <section className="py-20 px-8 bg-white">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold text-slate-900 mb-4">How It Works</h2>
                        <p className="text-slate-600">Get started in 3 simple steps</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {[
                            { step: '1', title: "Sign Up & Choose", desc: "Create your account and select your board, class, and subjects." },
                            { step: '2', title: "Join a Class", desc: "Pick a live batch, book a one-on-one session, or start with recorded lectures." },
                            { step: '3', title: "Learn & Grow", desc: "Attend courses, track your progress, and achieve your academic goals." },
                        ].map((item, i) => (
                            <div key={i} className="text-center space-y-4">
                                <div className="w-16 h-16 bg-accent-light/30 rounded-full flex items-center justify-center text-primary-dark text-2xl font-bold mx-auto">
                                    {item.step}
                                </div>
                                <h3 className="text-xl font-bold text-slate-900">{item.title}</h3>
                                <p className="text-slate-600">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="py-20 px-8 bg-secondary">
                <div className="max-w-3xl mx-auto text-center space-y-8">
                    <h2 className="text-4xl font-bold text-white">Ready to Start Learning?</h2>
                    <p className="text-xl text-accent-light">Join thousands of students excelling with EduBees</p>
                    <Link href="/signup" className="inline-flex items-center gap-2 px-10 py-4 rounded-xl bg-white text-primary-dark text-lg font-bold hover:bg-accent-light/20 transition shadow-xl no-underline">
                        Get Started Free <ArrowRight className="w-5 h-5" />
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-8 px-8 bg-slate-900 text-slate-400 text-center text-sm">
                <p>&copy; 2026 EduBees. All rights reserved.</p>
            </footer>
        </main>
    );
}

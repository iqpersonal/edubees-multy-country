'use client';

import { useEffect, useState } from 'react';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db, isFirebaseAvailable } from '@/lib/firebase';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import { Award, BookOpen, Clock, Users, ArrowRight } from 'lucide-react';

interface ClassSession {
    id: string;
    title: string;
    description: string;
    subject: string;
    board: string;
    standard: string;
    teacherName: string;
    type: 'live' | 'recorded' | 'hybrid';
    mode: 'one-on-one' | 'batch';
    status: string;
    maxStudents: number;
    enrolledCount: number;
    duration: number;
    price: number;
    currency: string;
    scheduledAt: string;
}

export default function CoursesPage() {
            const [classes, setClasses] = useState<ClassSession[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchClasses = async () => {
            try {
                if (!isFirebaseAvailable()) {
                    setLoading(false);
                    return;
                }
                try {
                    const q = query(
                        collection(db, 'classes'),
                        where('status', 'in', ['scheduled', 'live']),
                        orderBy('createdAt', 'desc')
                    );
                    const snap = await getDocs(q);
                    setClasses(snap.docs.map(d => ({ id: d.id, ...d.data() } as ClassSession)));
                } catch {
                    const snap = await getDocs(collection(db, 'classes'));
                    const all = snap.docs.map(d => ({ id: d.id, ...d.data() } as ClassSession));
                    setClasses(all.filter(c => c.status !== 'cancelled' && c.status !== 'draft'));
                }
            } catch (error) {
                console.error('Error fetching classes:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchClasses();
    }, []);

    const formatMode = (mode: string) =>
        !mode ? '' : mode === 'one-on-one' ? 'One-on-One' : mode.charAt(0).toUpperCase() + mode.slice(1);

    return (
        <main className="min-h-screen flex flex-col bg-slate-50">
            <Navbar />

            <section className="bg-white border-b border-slate-100 py-16 px-8">
                <div className="max-w-7xl mx-auto text-center">
                    <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">Courses</h1>
                    <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                        Explore our courses designed to help you excel in CBSE and Kerala State Board exams.
                    </p>
                </div>
            </section>

            <section className="py-16 px-8">
                <div className="max-w-7xl mx-auto">
                    {loading ? (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {[1, 2, 3].map((n) => (
                                <div key={n} className="bg-white rounded-2xl p-6 h-96 animate-pulse border border-slate-100">
                                    <div className="w-full h-48 bg-slate-100 rounded-xl mb-4"></div>
                                    <div className="h-6 bg-slate-100 rounded w-3/4 mb-2"></div>
                                    <div className="h-4 bg-slate-100 rounded w-1/2"></div>
                                </div>
                            ))}
                        </div>
                    ) : classes.length === 0 ? (
                        <div className="text-center py-20">
                            <h3 className="text-xl font-medium text-slate-900">No courses available yet.</h3>
                            <p className="text-slate-500 mt-2">Check back soon for new content.</p>
                        </div>
                    ) : (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {classes.map((cls) => (
                                <Link
                                    href={`/courses/${cls.id}`}
                                    key={cls.id}
                                    className="group bg-white rounded-2xl overflow-hidden border border-slate-100 hover:shadow-xl hover:border-accent-light transition-all duration-300 flex flex-col"
                                >
                                    <div className="h-48 bg-gradient-to-br from-amber-50 to-slate-100 relative overflow-hidden group-hover:scale-105 transition-transform duration-500">
                                        <div className="absolute inset-0 flex items-center justify-center text-accent-light">
                                            <BookOpen className="w-12 h-12" />
                                        </div>
                                        <div className="absolute top-4 left-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-primary-dark uppercase tracking-wider shadow-sm">
                                            {cls.subject}
                                        </div>
                                        <div className="absolute top-4 right-4 bg-secondary/90 backdrop-blur px-2.5 py-1 rounded-full text-xs font-bold text-white uppercase tracking-wider shadow-sm">
                                            {cls.type}
                                        </div>
                                    </div>

                                    <div className="p-6 flex-1 flex flex-col">
                                        <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                                            <span className="flex items-center gap-1"><Award className="w-3 h-3" /> {cls.board} — Std {cls.standard}</span>
                                            <span>•</span>
                                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {cls.duration} min</span>
                                        </div>

                                        <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-primary-dark transition-colors line-clamp-2">
                                            {cls.title}
                                        </h3>

                                        <p className="text-slate-600 text-sm line-clamp-2 mb-4 flex-1">
                                            {cls.description || 'Join this class to master the subject with expert instruction.'}
                                        </p>

                                        <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
                                            <Users className="w-3 h-3" />
                                            <span>{cls.enrolledCount || 0}/{cls.maxStudents} students</span>
                                            <span>•</span>
                                            <span>{formatMode(cls.mode)}</span>
                                        </div>

                                        <div className="flex items-center justify-between pt-4 border-t border-slate-50 mt-auto">
                                            <div className="text-lg font-bold text-slate-900">
                                                {"₹"}{cls.price} <span className="text-xs font-medium text-slate-500">{cls.currency}</span>
                                            </div>
                                            <div className="flex items-center gap-1 text-secondary text-sm font-semibold group-hover:translate-x-1 transition-transform">
                                                View <ArrowRight className="w-4 h-4" />
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </main>
    );
}

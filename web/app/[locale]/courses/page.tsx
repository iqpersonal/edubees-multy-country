'use client';

import { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db, isFirebaseAvailable } from '@/lib/firebase';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import { useTranslations, useLocale } from 'next-intl';
import { Award, BookOpen, Clock, Users, ArrowRight } from 'lucide-react';
import { ListSkeleton } from '@/components/Skeletons';

interface Course {
    id: string;
    title: string;
    description?: string;
    subject: string;
    level: string;
    price: number;
    currency: string;
    tutorId: string;
    curriculum: string;
}

export default function CoursesPage() {
    const t = useTranslations('HomePage'); // Reusing common translations or add new ones
    const locale = useLocale();
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCourses = async () => {
            try {
                // Check if Firebase is configured
                if (!isFirebaseAvailable()) {
                    setLoading(false);
                    return;
                }
                const querySnapshot = await getDocs(collection(db, 'courses'));
                const coursesData = querySnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                })) as Course[];
                setCourses(coursesData);
            } catch (error) {
                console.error("Error fetching courses:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchCourses();
    }, []);

    return (
        <main className="min-h-screen flex flex-col bg-slate-50">
            <Navbar />

            {/* Header Section */}
            <section className="bg-white border-b border-slate-100 py-16 px-8">
                <div className="max-w-7xl mx-auto text-center">
                    <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">{t('nav.courses')}</h1>
                    <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                        Explore our premium selection of courses designed to help you excel in your studies.
                    </p>
                </div>
            </section>

            {/* Courses Grid */}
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
                    ) : courses.length === 0 ? (
                        <div className="text-center py-20">
                            <h3 className="text-xl font-medium text-slate-900">No courses available yet.</h3>
                            <p className="text-slate-500">Check back soon for new content.</p>
                        </div>
                    ) : (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {courses.map((course) => (
                                <Link
                                    href={`/${locale}/courses/${course.id}`}
                                    key={course.id}
                                    className="group bg-white rounded-2xl overflow-hidden border border-slate-100 hover:shadow-xl hover:border-primary/20 transition-all duration-300 flex flex-col"
                                >
                                    {/* Card Header/Image Placeholder */}
                                    <div className="h-48 bg-gradient-to-br from-slate-100 to-slate-200 relative overflow-hidden group-hover:scale-105 transition-transform duration-500">
                                        <div className="absolute inset-0 flex items-center justify-center text-slate-300">
                                            <BookOpen className="w-12 h-12" />
                                        </div>
                                        <div className="absolute top-4 left-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-primary uppercase tracking-wider shadow-sm">
                                            {course.subject}
                                        </div>
                                    </div>

                                    {/* Card Content */}
                                    <div className="p-6 flex-1 flex flex-col">
                                        <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                                            <span className="flex items-center gap-1"><Award className="w-3 h-3" /> {course.level}</span>
                                            <span>•</span>
                                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Self-paced</span>
                                        </div>

                                        <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-primary transition-colors line-clamp-2">
                                            {course.title}
                                        </h3>

                                        <p className="text-slate-600 text-sm line-clamp-2 mb-6 flex-1">
                                            {course.description || "Master this subject with our comprehensive curriculum and expert instruction."}
                                        </p>

                                        <div className="flex items-center justify-between pt-4 border-t border-slate-50 mt-auto">
                                            <div className="text-lg font-bold text-slate-900">
                                                {course.price} <span className="text-xs font-medium text-slate-500">{course.currency}</span>
                                            </div>
                                            <div className="flex items-center gap-1 text-primary text-sm font-semibold group-hover:translate-x-1 transition-transform">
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

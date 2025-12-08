'use client';

import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useTranslations } from 'next-intl';
import { BookOpen, Award, CheckCircle, Clock, Video, FileText, User } from 'lucide-react';

interface Course {
    id: string;
    title: string;
    titleAr?: string;
    subject: string;
    level: string;
    curriculum: string;
    price: number;
    currency: string;
    tutorId: string;
    description?: string;
    descriptionAr?: string;
}

export default function CourseDetails({ courseId }: { courseId: string }) {
    const t = useTranslations('CourseDetails');
    const [course, setCourse] = useState<Course | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchCourse = async () => {
            try {
                const docRef = doc(db, 'courses', courseId);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    setCourse({ id: docSnap.id, ...docSnap.data() } as Course);
                } else {
                    setError('Course not found');
                }
            } catch (err) {
                console.error(err);
                setError('Error loading course');
            } finally {
                setLoading(false);
            }
        };

        fetchCourse();
    }, [courseId]);

    if (loading) return (
        <div className="flex justify-center items-center h-[50vh]">
            <div className="animate-spin h-10 w-10 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
    );

    if (error) return (
        <div className="max-w-4xl mx-auto mt-10 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-center">
            {t('error', { error })}
        </div>
    );

    if (!course) return <div className="text-center mt-10">{t('notFound')}</div>;

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

            {/* Breadcrumb / Category Tag */}
            <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
                <span className="px-3 py-1 bg-primary/10 text-primary rounded-full font-medium">
                    {course.subject}
                </span>
                <span>•</span>
                <span>{course.level}</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                {/* Left Column: Main Content */}
                <div className="lg:col-span-2 space-y-8">

                    {/* Header */}
                    <div>
                        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 leading-tight mb-4">
                            {course.title}
                        </h1>
                        <p className="text-lg text-slate-600">
                            {t('curriculum')}: <span className="font-semibold text-slate-800">{course.curriculum}</span>
                        </p>
                    </div>

                    {/* About Course */}
                    <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-sm">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">{t('aboutCourse')}</h2>
                        <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed">
                            {course.description || t('noDescription')}
                        </div>
                    </div>

                    {/* Curriculum / Modules Placeholder */}
                    <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-sm">
                        <h2 className="text-2xl font-bold text-slate-900 mb-6">{t('courseContent')}</h2>
                        <div className="space-y-4">
                            {[1, 2, 3].map((module) => (
                                <div key={module} className="border border-slate-200 rounded-lg p-4 flex justify-between items-center bg-slate-50 hover:bg-white transition cursor-pointer">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                                            {module}
                                        </div>
                                        <span className="font-medium text-slate-700">Module Title Placeholder</span>
                                    </div>
                                    <Clock className="w-4 h-4 text-slate-400" />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Instructor */}
                    <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-sm">
                        <h2 className="text-2xl font-bold text-slate-900 mb-6">{t('tutor')}</h2>
                        <div className="flex items-center gap-4">
                            <div className="w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center text-slate-400">
                                <User className="w-8 h-8" />
                            </div>
                            <div>
                                <div className="font-bold text-lg text-slate-900">{course.tutorId}</div>
                                <div className="text-slate-500 text-sm">Professional Tutor</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Sidebar */}
                <div className="lg:col-span-1">
                    <div className="sticky top-24 space-y-6">

                        {/* Price Card */}
                        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
                            <div className="p-1 bg-gradient-to-r from-primary to-secondary"></div>
                            <div className="p-6 md:p-8">
                                <div className="flex items-end gap-2 mb-2">
                                    <span className="text-4xl font-bold text-slate-900">{course.price}</span>
                                    <span className="text-xl font-medium text-slate-500 mb-1">{course.currency}</span>
                                </div>
                                <div className="text-sm text-slate-400 mb-8">{t('perCourse')}</div>

                                <button className="w-full py-4 bg-primary text-white rounded-xl font-bold text-lg hover:bg-primary-dark hover:shadow-lg hover:shadow-primary/30 transition-all transform hover:-translate-y-1">
                                    {t('enrollNow')}
                                </button>

                                <div className="mt-4 text-center text-xs text-slate-400">
                                    {t('moneyBack')}
                                </div>

                                <div className="border-t border-slate-100 my-6"></div>

                                <div className="space-y-4">
                                    <div className="font-semibold text-slate-900 mb-2">{t('includes')}</div>
                                    <ul className="space-y-3">
                                        <li className="flex items-center gap-3 text-sm text-slate-600">
                                            <Video className="w-4 h-4 text-primary" />
                                            <span>24 hours on-demand video</span>
                                        </li>
                                        <li className="flex items-center gap-3 text-sm text-slate-600">
                                            <FileText className="w-4 h-4 text-primary" />
                                            <span>Downloadable resources</span>
                                        </li>
                                        <li className="flex items-center gap-3 text-sm text-slate-600">
                                            <Award className="w-4 h-4 text-primary" />
                                            <span>{t('features.certificates')}</span>
                                        </li>
                                        <li className="flex items-center gap-3 text-sm text-slate-600">
                                            <BookOpen className="w-4 h-4 text-primary" />
                                            <span>{t('features.materials')}</span>
                                        </li>
                                        <li className="flex items-center gap-3 text-sm text-slate-600">
                                            <CheckCircle className="w-4 h-4 text-primary" />
                                            <span>{t('features.expertSupport')}</span>
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                        {/* Secure Payment Badge */}
                        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                            Secure Payment
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

'use client';

import { useEffect, useState } from 'react';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import {
    User, Star, BookOpen, GraduationCap, Clock,
    Shield, CheckCircle, Award, Users, Calendar,
    Phone, Mail, Linkedin, ArrowRight, Share2, Link2, BadgeCheck
} from 'lucide-react';

interface InstructorData {
    id: string;
    name: string;
    email?: string;
    bio?: string;
    photoURL?: string;
    subjects?: string[];
    hourlyRate?: number;
    qualifications?: string;
    verified?: boolean;
    role?: string;
    rating?: number;
    reviewCount?: number;
    whatsapp?: string;
    linkedin?: string;
    experienceYears?: number;
    boards?: string[];
    languages?: string[];
    education?: string;
}

interface ClassSession {
    id: string;
    title: string;
    subject: string;
    board: string;
    standard: string;
    type: 'live' | 'recorded' | 'hybrid';
    price: number;
    currency: string;
    duration: number;
    scheduledAt: string;
    status: string;
    enrolledCount?: number;
    maxStudents?: number;
}

export default function InstructorProfile({ instructorId }: { instructorId: string }) {
    const [profile, setProfile] = useState<InstructorData | null>(null);
    const [classes, setClasses] = useState<ClassSession[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Try users collection first (primary), then profiles as fallback
                let profileData: InstructorData | null = null;

                const userSnap = await getDoc(doc(db, 'users', instructorId));
                if (userSnap.exists()) {
                    profileData = { id: userSnap.id, ...userSnap.data() } as InstructorData;
                } else {
                    const profileSnap = await getDoc(doc(db, 'profiles', instructorId));
                    if (profileSnap.exists()) {
                        profileData = { id: profileSnap.id, ...profileSnap.data() } as InstructorData;
                    }
                }

                if (!profileData) {
                    setError('Instructor not found');
                    setLoading(false);
                    return;
                }

                setProfile(profileData);

                const classesQuery = query(
                    collection(db, 'classes'),
                    where('teacherId', '==', instructorId)
                );
                const classesSnap = await getDocs(classesQuery);
                setClasses(
                    classesSnap.docs
                        .map(d => ({ id: d.id, ...d.data() } as ClassSession))
                        .filter(c => c.status !== 'cancelled' && c.status !== 'draft')
                );
            } catch (err) {
                console.error(err);
                setError('Error loading instructor profile');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [instructorId]);

    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const shareText = profile ? `Check out ${profile.name} — a Verified EduBees Tutor!` : '';

    const copyLink = () => {
        navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    if (loading) return (
        <div className="flex justify-center items-center h-[50vh]">
            <div className="animate-spin h-10 w-10 border-4 border-secondary border-t-transparent rounded-full" />
        </div>
    );

    if (error || !profile) return (
        <div className="max-w-4xl mx-auto mt-10 p-8 bg-red-50 border border-red-200 rounded-2xl text-red-600 text-center">
            {error || 'Instructor not found'}
        </div>
    );

    const typeBadgeColor: Record<string, string> = {
        live: 'bg-red-100 text-red-700',
        recorded: 'bg-blue-100 text-blue-700',
        hybrid: 'bg-purple-100 text-purple-700',
    };

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

            {/* Hero Card */}
            <div className="bg-gradient-to-br from-amber-50 via-white to-slate-50 rounded-3xl border border-slate-100 shadow-lg overflow-hidden mb-8">
                <div className="h-2 bg-gradient-to-r from-amber-400 via-secondary to-primary-dark" />
                <div className="p-8 sm:p-10">
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8">
                        {/* Avatar */}
                        {profile.photoURL ? (
                            <img src={profile.photoURL} alt={profile.name} className="w-32 h-32 rounded-2xl object-cover border-4 border-white shadow-lg" />
                        ) : (
                            <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-amber-100 to-amber-200 flex items-center justify-center border-4 border-white shadow-lg">
                                <span className="text-5xl font-bold text-amber-600">{profile.name.charAt(0).toUpperCase()}</span>
                            </div>
                        )}

                        {/* Info */}
                        <div className="text-center sm:text-left flex-1">
                            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">{profile.name}</h1>

                            {/* Verified EduBees Tutor Badge */}
                            <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-100 to-amber-50 border border-amber-200 rounded-full mb-4">
                                <BadgeCheck className="w-5 h-5 text-amber-600" />
                                <span className="text-sm font-bold text-amber-800">Verified EduBees Tutor</span>
                                <Shield className="w-4 h-4 text-amber-500" />
                            </div>

                            {profile.subjects && profile.subjects.length > 0 && (
                                <div className="flex flex-wrap gap-2 justify-center sm:justify-start mb-4">
                                    {profile.subjects.map(sub => (
                                        <span key={sub} className="bg-white/80 backdrop-blur text-primary-dark rounded-full px-4 py-1.5 text-sm font-semibold border border-amber-100 shadow-sm">
                                            {sub}
                                        </span>
                                    ))}
                                </div>
                            )}

                            {profile.bio && (
                                <p className="text-slate-600 leading-relaxed max-w-2xl">{profile.bio}</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Share & Stats Row */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
                {/* Stats Pills */}
                <div className="flex flex-wrap gap-3">
                    {profile.rating != null && profile.rating > 0 && (
                        <div className="flex items-center gap-1.5 px-4 py-2 bg-white rounded-xl border border-slate-100 shadow-sm">
                            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                            <span className="font-bold text-slate-900">{profile.rating.toFixed(1)}</span>
                            {profile.reviewCount != null && <span className="text-slate-400 text-sm">({profile.reviewCount})</span>}
                        </div>
                    )}
                    {profile.experienceYears != null && (
                        <div className="flex items-center gap-1.5 px-4 py-2 bg-white rounded-xl border border-slate-100 shadow-sm">
                            <Clock className="w-4 h-4 text-secondary" />
                            <span className="font-bold text-slate-900">{profile.experienceYears}</span>
                            <span className="text-slate-400 text-sm">yrs exp.</span>
                        </div>
                    )}
                    <div className="flex items-center gap-1.5 px-4 py-2 bg-white rounded-xl border border-slate-100 shadow-sm">
                        <BookOpen className="w-4 h-4 text-purple-500" />
                        <span className="font-bold text-slate-900">{classes.length}</span>
                        <span className="text-slate-400 text-sm">courses</span>
                    </div>
                    {profile.hourlyRate != null && (
                        <div className="flex items-center gap-1.5 px-4 py-2 bg-white rounded-xl border border-slate-100 shadow-sm">
                            <span className="font-bold text-slate-900">{"₹"}{profile.hourlyRate}</span>
                            <span className="text-slate-400 text-sm">/hr</span>
                        </div>
                    )}
                </div>

                {/* Share Buttons */}
                <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-400 mr-1"><Share2 className="w-4 h-4 inline" /> Share:</span>
                    <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition flex items-center gap-1"><Linkedin className="w-3 h-3" /> LinkedIn</a>
                    <a href={`https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-xs font-bold hover:bg-green-100 transition">WhatsApp</a>
                    <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-sky-50 text-sky-700 rounded-lg text-xs font-bold hover:bg-sky-100 transition">X</a>
                    <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold hover:bg-blue-100 transition">Facebook</a>
                    <button onClick={copyLink} className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-200 transition flex items-center gap-1"><Link2 className="w-3 h-3" /> {copied ? 'Copied!' : 'Copy'}</button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column */}
                <div className="lg:col-span-2 space-y-6">

                    {/* Teaching Details */}
                    {(profile.boards || profile.languages || profile.qualifications) && (
                        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
                            <h2 className="text-xl font-bold text-slate-900 mb-4">Teaching Details</h2>
                            <div className="space-y-4">
                                {profile.qualifications && (
                                    <div className="flex items-start gap-3">
                                        <GraduationCap className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                                        <div>
                                            <p className="text-sm font-medium text-slate-500">Qualifications</p>
                                            <p className="text-slate-800">{profile.qualifications}</p>
                                        </div>
                                    </div>
                                )}
                                {profile.boards && profile.boards.length > 0 && (
                                    <div className="flex items-start gap-3">
                                        <Award className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                                        <div>
                                            <p className="text-sm font-medium text-slate-500">Boards</p>
                                            <div className="flex flex-wrap gap-2 mt-1">
                                                {profile.boards.map(b => (
                                                    <span key={b} className="bg-slate-50 text-slate-700 rounded-lg px-3 py-1 text-sm border border-slate-100">{b}</span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                                {profile.languages && profile.languages.length > 0 && (
                                    <div className="flex items-start gap-3">
                                        <Users className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                                        <div>
                                            <p className="text-sm font-medium text-slate-500">Languages</p>
                                            <p className="text-slate-800">{profile.languages.join(', ')}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Courses */}
                    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
                        <h2 className="text-xl font-bold text-slate-900 mb-4">Courses</h2>
                        {classes.length === 0 ? (
                            <p className="text-slate-500 text-center py-8">No courses yet.</p>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {classes.map(cls => (
                                    <Link key={cls.id} href={`/courses/${cls.id}`} className="block border border-slate-100 rounded-xl p-5 hover:shadow-lg hover:border-amber-200 transition-all group">
                                        <div className="flex items-start justify-between mb-2">
                                            <h3 className="font-bold text-slate-900 line-clamp-1 group-hover:text-primary-dark transition-colors">{cls.title}</h3>
                                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${typeBadgeColor[cls.type] ?? 'bg-slate-100 text-slate-600'}`}>
                                                {cls.type}
                                            </span>
                                        </div>
                                        <p className="text-sm text-slate-500 mb-3">{cls.subject} · {cls.board}{cls.standard ? ` — Std ${cls.standard}` : ''}</p>
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="font-bold text-lg text-primary-dark">{"₹"}{cls.price}</span>
                                            <div className="flex items-center gap-3 text-slate-400">
                                                <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{cls.duration}min</span>
                                                {cls.enrolledCount != null && <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{cls.enrolledCount}/{cls.maxStudents}</span>}
                                            </div>
                                        </div>
                                        <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-secondary opacity-0 group-hover:opacity-100 transition-opacity">
                                            View Course <ArrowRight className="w-3 h-3" />
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                    <div className="lg:sticky lg:top-6 space-y-6">

                        {/* Contact Card */}
                        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                            <div className="h-1.5 bg-gradient-to-r from-amber-400 to-secondary" />
                            <div className="p-6">
                                <h3 className="font-bold text-slate-900 mb-4 text-center">Get in Touch</h3>

                                {profile.hourlyRate != null && (
                                    <div className="text-center mb-4">
                                        <span className="text-3xl font-bold text-slate-900">{"₹"}{profile.hourlyRate}</span>
                                        <span className="text-slate-500">/hr</span>
                                    </div>
                                )}

                                <button className="w-full bg-secondary hover:bg-primary-dark text-white font-bold py-3.5 px-4 rounded-xl transition-all transform hover:-translate-y-0.5 hover:shadow-lg hover:shadow-amber-200/40 flex items-center justify-center gap-2 mb-4">
                                    <BookOpen className="w-5 h-5" /> Book a Class
                                </button>

                                <div className="flex items-center justify-center gap-3">
                                    {profile.whatsapp && (
                                        <a href={`https://wa.me/${profile.whatsapp}`} target="_blank" rel="noopener noreferrer" className="p-2.5 rounded-xl bg-green-50 text-green-700 hover:bg-green-100 transition" title="WhatsApp">
                                            <Phone className="w-5 h-5" />
                                        </a>
                                    )}
                                    {profile.linkedin && (
                                        <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="p-2.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 transition" title="LinkedIn">
                                            <Linkedin className="w-5 h-5" />
                                        </a>
                                    )}
                                    {profile.email && (
                                        <a href={`mailto:${profile.email}`} className="p-2.5 rounded-xl bg-slate-50 text-slate-700 hover:bg-slate-100 transition" title="Email">
                                            <Mail className="w-5 h-5" />
                                        </a>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Verified Trust Card */}
                        <div className="bg-gradient-to-br from-amber-50 to-white rounded-2xl border border-amber-100 p-6 text-center">
                            <div className="w-16 h-16 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                                <Shield className="w-8 h-8 text-amber-600" />
                            </div>
                            <h3 className="font-bold text-slate-900 mb-1">Verified Tutor</h3>
                            <p className="text-sm text-slate-500 mb-3">This tutor has been verified by EduBees for quality teaching.</p>
                            <div className="flex flex-wrap gap-2 justify-center text-xs">
                                <span className="flex items-center gap-1 px-2.5 py-1 bg-white rounded-full border border-amber-100 text-amber-800"><CheckCircle className="w-3 h-3" /> Identity Verified</span>
                                <span className="flex items-center gap-1 px-2.5 py-1 bg-white rounded-full border border-amber-100 text-amber-800"><CheckCircle className="w-3 h-3" /> Background Checked</span>
                                <span className="flex items-center gap-1 px-2.5 py-1 bg-white rounded-full border border-amber-100 text-amber-800"><CheckCircle className="w-3 h-3" /> Quality Assured</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
'use client';

import { useEffect, useState } from 'react';
import { db, auth } from '@/lib/firebase';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged, updateProfile } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { BookOpen, User, Mail, DollarSign, Save, ArrowLeft, GraduationCap, PenTool } from 'lucide-react';
import Link from 'next/link';

export default function TutorProfilePage() {
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Tutor specific fields
    const [formData, setFormData] = useState({
        displayName: '',
        email: '',
        bio: '',
        subjects: '', // Stored as comma separated string for input, array in DB
        hourlyRate: '0',
        qualifications: ''
    });

    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.push('/login');
                return;
            }
            setUser(currentUser);

            // Fetch User Data from Firestore
            try {
                const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
                if (userDoc.exists()) {
                    const data = userDoc.data();

                    // Verify Role
                    if (data.role !== 'teacher') {
                        // Redirect if not a tutor, or maybe allow them to upgrade here? 
                        // For now redirect to standard dashboard if not tutor
                        router.push('/dashboard');
                        return;
                    }

                    setFormData({
                        displayName: data.name || data.displayName || currentUser.displayName || '',
                        email: data.email || currentUser.email || '',
                        bio: data.bio || '',
                        subjects: data.subjects ? data.subjects.join(', ') : '',
                        hourlyRate: data.hourlyRate ? data.hourlyRate.toString() : '0',
                        qualifications: data.qualifications || ''
                    });
                }
            } catch (err) {
                console.error("Error fetching profile:", err);
            } finally {
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, [router]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);

        try {
            if (!user) return;

            // Process Subjects (Comma separated -> Array)
            const subjectsArray = formData.subjects.split(',').map(s => s.trim()).filter(s => s.length > 0);

            // Update Firestore
            await updateDoc(doc(db, 'users', user.uid), {
                name: formData.displayName,
                bio: formData.bio,
                subjects: subjectsArray,
                hourlyRate: parseFloat(formData.hourlyRate) || 0,
                qualifications: formData.qualifications,
                updatedAt: new Date().toISOString()
            });

            // Update Auth Profile (Display Name)
            if (auth.currentUser && formData.displayName !== auth.currentUser.displayName) {
                await updateProfile(auth.currentUser, {
                    displayName: formData.displayName
                });
            }

            setMessage({ type: 'success', text: 'Profile updated successfully!' });
        } catch (err: any) {
            console.error("Error updating profile:", err);
            setMessage({ type: 'error', text: 'Failed to update profile. Please try again.' });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex justify-center items-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <main className="min-h-screen bg-slate-50">
            {/* Navbar */}
            <nav className="w-full py-6 px-8 flex justify-between items-center bg-white sticky top-0 z-50 border-b border-slate-100">
                <Link href="/" className="text-2xl font-bold text-primary flex items-center gap-2">
                    <img src="/logo.png" alt="EduBees" className="w-8 h-8" />
                    <span>EduBees Tutor</span>
                </Link>
                <div className="flex items-center gap-4">
                    <Link href="/dashboard" className="text-slate-600 font-medium hover:text-primary transition flex items-center gap-2">
                        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
                    </Link>
                </div>
            </nav>

            <div className="max-w-2xl mx-auto px-4 py-12 md:px-8">
                <h1 className="text-3xl font-bold text-slate-900 mb-2">My Tutor Profile</h1>
                <p className="text-slate-500 mb-8">Manage the information visible to students.</p>

                <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
                    {message && (
                        <div className={`p-4 rounded-lg mb-6 ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                            {message.text}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">

                        {/* Basic Info */}
                        <div className="space-y-4">
                            <h2 className="text-lg font-bold text-slate-900 border-b pb-2">Basic Information</h2>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Display Name</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <input
                                        type="text"
                                        name="displayName"
                                        value={formData.displayName}
                                        onChange={handleChange}
                                        required
                                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Email <span className="text-xs text-slate-400 font-normal">(Read Only)</span></label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        disabled
                                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 outline-none cursor-not-allowed"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Professional Info */}
                        <div className="space-y-4 pt-4">
                            <h2 className="text-lg font-bold text-slate-900 border-b pb-2">Professional Details</h2>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">About Me (Bio)</label>
                                <textarea
                                    name="bio"
                                    value={formData.bio}
                                    onChange={handleChange}
                                    placeholder="Introduce yourself to students. What's your teaching style?"
                                    rows={4}
                                    required
                                    className="w-full p-4 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition resize-none"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Subjects</label>
                                    <div className="relative">
                                        <PenTool className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                        <input
                                            type="text"
                                            name="subjects"
                                            value={formData.subjects}
                                            onChange={handleChange}
                                            placeholder="Math, Physics, Chemistry (comma separated)"
                                            required
                                            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition"
                                        />
                                    </div>
                                    <p className="text-xs text-slate-400 mt-1">Separate multiple subjects with commas.</p>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Hourly Rate (â‚¹)</label>
                                    <div className="relative">
                                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                        <input
                                            type="number"
                                            name="hourlyRate"
                                            value={formData.hourlyRate}
                                            onChange={handleChange}
                                            min="0"
                                            required
                                            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Qualifications</label>
                                <div className="relative">
                                    <GraduationCap className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                                    <textarea
                                        name="qualifications"
                                        value={formData.qualifications}
                                        onChange={handleChange}
                                        placeholder="List your degrees, certifications, or relevant experience..."
                                        rows={3}
                                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition resize-none"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition shadow-lg shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {saving ? 'Saving...' : <><Save className="w-5 h-5" /> Save Profile</>}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </main>
    );
}

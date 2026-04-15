'use client';

import { useEffect, useState, useRef } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, auth, storage } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Navbar from '@/components/layout/Navbar';
import {
  User, Save, Camera, Plus, X, BookOpen,
  GraduationCap, Clock, MapPin, DollarSign,
  Languages, Shield, CheckCircle,
} from 'lucide-react';

const PREDEFINED_SUBJECTS = [
  'Mathematics', 'Physics', 'Chemistry', 'Biology', 'English',
  'Hindi', 'Social Science', 'Malayalam', 'Computer Science',
  'Economics', 'Accountancy',
];

const PREDEFINED_LANGUAGES = [
  'English', 'Hindi', 'Malayalam', 'Tamil', 'Kannada',
];

const BOARDS = ['CBSE', 'Kerala State Board'];
const STANDARDS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MODES = ['One-on-One', 'Batch'];

interface ProfileData {
  name: string;
  headline: string;
  bio: string;
  photoURL: string;
  subjects: string[];
  boards: string[];
  standards: string[];
  mode: string[];
  education: string;
  experience: number;
  languages: string[];
  hourlyRate: number;
  currency: string;
  socialLinks: { whatsapp: string; linkedin: string; email: string };
}

const defaultProfile: ProfileData = {
  name: '',
  headline: '',
  bio: '',
  photoURL: '',
  subjects: [],
  boards: [],
  standards: [],
  mode: [],
  education: '',
  experience: 0,
  languages: [],
  hourlyRate: 0,
  currency: 'INR',
  socialLinks: { whatsapp: '', linkedin: '', email: '' },
};

export default function InstructorProfilePage() {
  const [profile, setProfile] = useState<ProfileData>(defaultProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uid, setUid] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [customSubject, setCustomSubject] = useState('');
  const [customLanguage, setCustomLanguage] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setLoading(false);
        return;
      }
      setUid(user.uid);
      try {
        const snap = await getDoc(doc(db, 'profiles', user.uid));
        if (snap.exists()) {
          const data = snap.data();
          setProfile({
            name: data.name || user.displayName || '',
            headline: data.headline || '',
            bio: data.bio || '',
            photoURL: data.photoURL || user.photoURL || '',
            subjects: data.subjects || [],
            boards: data.boards || [],
            standards: data.standards || [],
            mode: data.mode || [],
            education: data.education || '',
            experience: data.experience || 0,
            languages: data.languages || [],
            hourlyRate: data.hourlyRate || 0,
            currency: data.currency || 'INR',
            socialLinks: {
              whatsapp: data.socialLinks?.whatsapp || '',
              linkedin: data.socialLinks?.linkedin || '',
              email: data.socialLinks?.email || user.email || '',
            },
          });
        } else {
          setProfile((prev) => ({
            ...prev,
            name: user.displayName || '',
            photoURL: user.photoURL || '',
            socialLinks: { ...prev.socialLinks, email: user.email || '' },
          }));
        }
      } catch (err) {
        console.error('Error loading profile:', err);
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uid) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `profiles/${uid}/photo`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setProfile((prev) => ({ ...prev, photoURL: url }));
    } catch (err) {
      console.error('Error uploading photo:', err);
    } finally {
      setUploading(false);
    }
  };

  const toggleArrayField = (field: keyof ProfileData, value: string) => {
    setProfile((prev) => {
      const arr = prev[field] as string[];
      return {
        ...prev,
        [field]: arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value],
      };
    });
  };

  const addCustomChip = (field: keyof ProfileData, value: string, setter: (v: string) => void) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setProfile((prev) => {
      const arr = prev[field] as string[];
      if (arr.includes(trimmed)) return prev;
      return { ...prev, [field]: [...arr, trimmed] };
    });
    setter('');
  };

  const removeChip = (field: keyof ProfileData, value: string) => {
    setProfile((prev) => ({
      ...prev,
      [field]: (prev[field] as string[]).filter((v) => v !== value),
    }));
  };

  const handleSave = async () => {
    if (!uid) return;
    setSaving(true);
    setMessage(null);
    try {
      await setDoc(doc(db, 'profiles', uid), { ...profile, updatedAt: new Date().toISOString() }, { merge: true });
      setMessage({ type: 'success', text: 'Profile saved successfully!' });
    } catch (err) {
      console.error('Error saving profile:', err);
      setMessage({ type: 'error', text: 'Failed to save profile. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-secondary" />
        </div>
      </>
    );
  }

  if (!uid) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="text-center">
            <Shield className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-slate-700 mb-2">Not Logged In</h2>
            <p className="text-slate-500">Please log in to edit your instructor profile.</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 pb-16">
        <div className="max-w-3xl mx-auto px-4 pt-10">
          <h1 className="text-3xl font-bold text-slate-900 mb-1">Instructor Profile</h1>
          <p className="text-slate-500 mb-8">Edit your public teaching profile</p>

          {message && (
            <div
              className={`p-4 rounded-xl mb-6 flex items-center gap-2 ${
                message.type === 'success'
                  ? 'bg-accent-light/20 text-primary-dark border border-accent-light'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              {message.type === 'success' && <CheckCircle className="w-5 h-5 flex-shrink-0" />}
              {message.text}
            </div>
          )}
          {/* Section 1: Basic Info */}
          <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-6">
              <User className="w-5 h-5 text-secondary" /> Basic Info
            </h2>

            <div className="flex items-center gap-6 mb-6">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center border-2 border-slate-200">
                  {profile.photoURL ? (
                    <img src={profile.photoURL} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-10 h-10 text-slate-400" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 w-8 h-8 bg-secondary rounded-full flex items-center justify-center text-white shadow-md hover:bg-primary-dark transition"
                >
                  {uploading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>
              <div className="text-sm text-slate-500">Click the camera icon to upload a profile photo</div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Headline</label>
                <input
                  type="text"
                  value={profile.headline}
                  onChange={(e) => setProfile((p) => ({ ...p, headline: e.target.value }))}
                  placeholder="e.g. CBSE Physics Expert, 8+ Years Experience"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Bio</label>
                <textarea
                  value={profile.bio}
                  onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition resize-none"
                />
              </div>
            </div>
          </section>
          {/* Section 2: Teaching Details */}
          <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-6">
              <BookOpen className="w-5 h-5 text-secondary" /> Teaching Details
            </h2>

            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">Subjects</label>
              <div className="flex flex-wrap gap-2 mb-3">
                {PREDEFINED_SUBJECTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleArrayField('subjects', s)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
                      profile.subjects.includes(s)
                        ? 'bg-secondary text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 mb-2">
                {profile.subjects
                  .filter((s) => !PREDEFINED_SUBJECTS.includes(s))
                  .map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium bg-secondary text-white"
                    >
                      {s}
                      <button type="button" onClick={() => removeChip('subjects', s)} className="hover:text-accent-light">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomChip('subjects', customSubject, setCustomSubject);
                    }
                  }}
                  placeholder="Add custom subject"
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => addCustomChip('subjects', customSubject, setCustomSubject)}
                  className="px-3 py-2 bg-secondary text-white rounded-lg hover:bg-primary-dark transition"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">Boards</label>
              <div className="flex flex-wrap gap-4">
                {BOARDS.map((b) => (
                  <label key={b} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profile.boards.includes(b)}
                      onChange={() => toggleArrayField('boards', b)}
                      className="w-4 h-4 rounded border-slate-300 text-secondary focus:ring-secondary"
                    />
                    <span className="text-sm text-slate-700">{b}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">Standards</label>
              <div className="flex flex-wrap gap-2">
                {STANDARDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleArrayField('standards', s)}
                    className={`w-10 h-10 rounded-lg text-sm font-medium transition ${
                      profile.standards.includes(s)
                        ? 'bg-secondary text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Teaching Mode</label>
              <div className="flex flex-wrap gap-4">
                {MODES.map((m) => (
                  <label key={m} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profile.mode.includes(m)}
                      onChange={() => toggleArrayField('mode', m)}
                      className="w-4 h-4 rounded border-slate-300 text-secondary focus:ring-secondary"
                    />
                    <span className="text-sm text-slate-700">{m}</span>
                  </label>
                ))}
              </div>
            </div>
          </section>
          {/* Section 3: Qualifications */}
          <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-6">
              <GraduationCap className="w-5 h-5 text-secondary" /> Qualifications
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Education</label>
                <input
                  type="text"
                  value={profile.education}
                  onChange={(e) => setProfile((p) => ({ ...p, education: e.target.value }))}
                  placeholder="e.g. M.Sc Physics, B.Ed"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Years of Experience</label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="number"
                    value={profile.experience}
                    onChange={(e) => setProfile((p) => ({ ...p, experience: Number(e.target.value) }))}
                    min={0}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Languages</label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {PREDEFINED_LANGUAGES.map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => toggleArrayField('languages', l)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
                        profile.languages.includes(l)
                          ? 'bg-secondary text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 mb-2">
                  {profile.languages
                    .filter((l) => !PREDEFINED_LANGUAGES.includes(l))
                    .map((l) => (
                      <span
                        key={l}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium bg-secondary text-white"
                      >
                        {l}
                        <button type="button" onClick={() => removeChip('languages', l)} className="hover:text-accent-light">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customLanguage}
                    onChange={(e) => setCustomLanguage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomChip('languages', customLanguage, setCustomLanguage);
                      }
                    }}
                    placeholder="Add custom language"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => addCustomChip('languages', customLanguage, setCustomLanguage)}
                    className="px-3 py-2 bg-secondary text-white rounded-lg hover:bg-primary-dark transition"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </section>
          {/* Section 4: Pricing */}
          <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-6">
              <DollarSign className="w-5 h-5 text-secondary" /> Pricing & Availability
            </h2>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Hourly Rate (INR)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">{"₹"}</span>
                <input
                  type="number"
                  value={profile.hourlyRate}
                  onChange={(e) => setProfile((p) => ({ ...p, hourlyRate: Number(e.target.value) }))}
                  min={0}
                  className="w-full pl-8 pr-4 py-3 rounded-xl border border-slate-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition"
                />
              </div>
            </div>
          </section>

          {/* Section 5: Social Links */}
          <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-6">
              <MapPin className="w-5 h-5 text-secondary" /> Social Links
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">WhatsApp Number</label>
                <input
                  type="text"
                  value={profile.socialLinks.whatsapp}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      socialLinks: { ...p.socialLinks, whatsapp: e.target.value },
                    }))
                  }
                  placeholder="+91 98765 43210"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">LinkedIn URL</label>
                <input
                  type="text"
                  value={profile.socialLinks.linkedin}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      socialLinks: { ...p.socialLinks, linkedin: e.target.value },
                    }))
                  }
                  placeholder="https://linkedin.com/in/yourprofile"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={profile.socialLinks.email}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      socialLinks: { ...p.socialLinks, email: e.target.value },
                    }))
                  }
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition"
                />
              </div>
            </div>
          </section>

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-3.5 bg-secondary text-white font-semibold rounded-xl hover:bg-primary-dark transition shadow-lg shadow-secondary/20 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Save Profile
              </>
            )}
          </button>
        </div>
      </main>
    </>
  );
}
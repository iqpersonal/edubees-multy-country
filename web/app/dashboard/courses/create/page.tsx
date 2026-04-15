'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { collection, addDoc, doc, setDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import Navbar from '@/components/layout/Navbar';
import CourseBuilder, { SectionData } from '@/components/courses/CourseBuilder';
import { ArrowLeft, BookOpen, Save, Loader2, Eye } from 'lucide-react';
import Link from 'next/link';

const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Computer Science', 'Economics', 'Business', 'Design', 'Marketing', 'Music', 'Photography'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'General'];
const CURRENCIES = ['SAR', 'AED', 'KWD', 'USD'];

export default function CreateCoursePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'details' | 'content' | 'settings'>('details');
  const [sections, setSections] = useState<SectionData[]>([]);

  const [form, setForm] = useState({
    title: '', subject: '', price: '', currency: 'SAR', description: '', level: 'General',
    tags: '', requirements: '', whatYouLearn: '',
  });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => { if (!u) router.push('/login'); else setUser(u); });
    return () => unsub();
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (status: 'draft' | 'published') => {
    if (!user) return;
    if (!form.title.trim()) { setError('Title is required'); return; }
    if (!form.subject) { setError('Subject is required'); return; }
    setLoading(true);
    setError('');

    try {
      const now = new Date().toISOString();
      const courseData = {
        title: form.title.trim(),
        subject: form.subject,
        price: parseFloat(form.price) || 0,
        currency: form.currency,
        description: form.description.trim(),
        level: form.level,
        creatorId: user.uid,
        creatorName: user.displayName || '',
        status,
        sectionCount: sections.length,
        lessonCount: sections.reduce((s, sec) => s + sec.lessons.length, 0),
        totalDuration: sections.reduce((s, sec) => s + sec.lessons.reduce((ls, l) => ls + l.estimatedMinutes, 0), 0),
        enrolledCount: 0,
        rating: 0,
        reviewCount: 0,
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
        requirements: form.requirements.split('\n').map(r => r.trim()).filter(Boolean),
        whatYouLearn: form.whatYouLearn.split('\n').map(w => w.trim()).filter(Boolean),
        createdAt: now,
        updatedAt: now,
        ...(status === 'published' ? { publishedAt: now } : {}),
      };

      const courseRef = await addDoc(collection(db, 'courses'), courseData);

      for (let si = 0; si < sections.length; si++) {
        const sec = sections[si];
        const sectionData = {
          courseId: courseRef.id,
          title: sec.title,
          description: sec.description,
          order: si,
          lessonCount: sec.lessons.length,
          totalDuration: sec.lessons.reduce((s, l) => s + l.estimatedMinutes, 0),
          createdAt: now,
          updatedAt: now,
        };
        const secRef = await addDoc(collection(db, 'courses', courseRef.id, 'sections'), sectionData);

        for (let li = 0; li < sec.lessons.length; li++) {
          const lesson = sec.lessons[li];
          const lessonData: any = {
            sectionId: secRef.id,
            courseId: courseRef.id,
            title: lesson.title,
            type: lesson.type,
            order: li,
            isFree: lesson.isFree,
            estimatedMinutes: lesson.estimatedMinutes,
            createdAt: now,
            updatedAt: now,
          };
          if (lesson.type === 'video') { lessonData.videoUrl = lesson.videoUrl || ''; lessonData.videoDuration = lesson.videoDuration || 0; }
          if (lesson.type === 'text') lessonData.content = lesson.content || '';
          if (lesson.type === 'quiz') { lessonData.quizQuestions = lesson.quizQuestions || []; lessonData.passingScore = lesson.passingScore || 70; }
          if (lesson.type === 'assignment') { lessonData.assignmentPrompt = lesson.assignmentPrompt || ''; lessonData.maxScore = lesson.maxScore || 100; }
          await addDoc(collection(db, 'courses', courseRef.id, 'sections', secRef.id, 'lessons'), lessonData);
        }
      }

      router.push('/creator-dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to create course');
    } finally {
      setLoading(false);
    }
  };
  const tabs = [
    { id: 'details' as const, label: 'Course Details' },
    { id: 'content' as const, label: 'Content Builder' },
    { id: 'settings' as const, label: 'Settings' },
  ];

  return (
    <main className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <Link href="/creator-dashboard" className="flex items-center text-slate-500 hover:text-primary mb-6 transition">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </Link>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 px-8 pt-8 pb-4">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary"><BookOpen className="w-6 h-6" /></div>
            <div><h1 className="text-2xl font-bold text-slate-900">Create New Course</h1><p className="text-slate-500 text-sm">Build your course with sections and lessons</p></div>
          </div>

          <div className="flex border-b border-slate-100 px-8">
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`px-4 py-3 text-sm font-medium border-b-2 transition ${activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>{tab.label}</button>
            ))}
          </div>

          {error && <div className="mx-8 mt-4 bg-red-50 text-red-600 p-4 rounded-lg border border-red-100 text-sm">{error}</div>}

          <div className="p-8">
            {activeTab === 'details' && (
              <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div><label className="text-sm font-semibold text-slate-700">Course Title *</label><input type="text" name="title" required className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="e.g. Complete Web Development" value={form.title} onChange={handleChange} /></div>
                  <div><label className="text-sm font-semibold text-slate-700">Subject *</label><select name="subject" required className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200 bg-white" value={form.subject} onChange={handleChange}><option value="">Select</option>{SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                </div>
                <div className="grid md:grid-cols-3 gap-6">
                  <div><label className="text-sm font-semibold text-slate-700">Price *</label><input type="number" name="price" min="0" className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200" placeholder="0 = Free" value={form.price} onChange={handleChange} /></div>
                  <div><label className="text-sm font-semibold text-slate-700">Currency</label><select name="currency" className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200 bg-white" value={form.currency} onChange={handleChange}>{CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                  <div><label className="text-sm font-semibold text-slate-700">Level</label><select name="level" className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200 bg-white" value={form.level} onChange={handleChange}>{LEVELS.map(l => <option key={l} value={l}>{l}</option>)}</select></div>
                </div>
                <div><label className="text-sm font-semibold text-slate-700">Description *</label><textarea name="description" rows={4} className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200" placeholder="What will students learn?" value={form.description} onChange={handleChange} /></div>
                <div><label className="text-sm font-semibold text-slate-700">What You Will Learn</label><textarea name="whatYouLearn" rows={3} className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200" placeholder="One learning outcome per line" value={form.whatYouLearn} onChange={handleChange} /></div>
                <div><label className="text-sm font-semibold text-slate-700">Requirements</label><textarea name="requirements" rows={3} className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200" placeholder="One prerequisite per line" value={form.requirements} onChange={handleChange} /></div>
                <div><label className="text-sm font-semibold text-slate-700">Tags</label><input type="text" name="tags" className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200" placeholder="Comma-separated tags" value={form.tags} onChange={handleChange} /></div>
              </div>
            )}

            {activeTab === 'content' && <CourseBuilder sections={sections} onChange={setSections} />}

            {activeTab === 'settings' && (
              <div className="space-y-6 max-w-lg">
                <div className="p-4 bg-amber-50 rounded-xl border border-amber-100">
                  <h4 className="font-medium text-amber-800">Course Status</h4>
                  <p className="text-sm text-amber-600 mt-1">Save as draft to continue editing, or publish to make it available to learners.</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h4 className="font-medium text-slate-700">Summary</h4>
                  <div className="mt-2 space-y-1 text-sm text-slate-600">
                    <p>Sections: {sections.length}</p>
                    <p>Lessons: {sections.reduce((s, sec) => s + sec.lessons.length, 0)}</p>
                    <p>Total Duration: {sections.reduce((s, sec) => s + sec.lessons.reduce((ls, l) => ls + l.estimatedMinutes, 0), 0)} minutes</p>
                    <p>Price: {form.price || '0'} {form.currency}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 px-8 py-4 border-t border-slate-100">
            <button type="button" onClick={() => handleSubmit('draft')} disabled={loading} className="px-6 py-2.5 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition disabled:opacity-50 flex items-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <Save className="w-4 h-4" /> Save Draft
            </button>
            <button type="button" onClick={() => handleSubmit('published')} disabled={loading} className="px-6 py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition disabled:opacity-50 flex items-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <Eye className="w-4 h-4" /> Publish
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
  const tabs = [
    { id: 'details' as const, label: 'Course Details' },
    { id: 'content' as const, label: 'Content Builder' },
    { id: 'settings' as const, label: 'Settings' },
  ];

  return (
    <main className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <Link href="/creator-dashboard" className="flex items-center text-slate-500 hover:text-primary mb-6 transition">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </Link>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 px-8 pt-8 pb-4">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary"><BookOpen className="w-6 h-6" /></div>
            <div><h1 className="text-2xl font-bold text-slate-900">Create New Course</h1><p className="text-slate-500 text-sm">Build your course with sections and lessons</p></div>
          </div>

          <div className="flex border-b border-slate-100 px-8">
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`px-4 py-3 text-sm font-medium border-b-2 transition ${activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>{tab.label}</button>
            ))}
          </div>

          {error && <div className="mx-8 mt-4 bg-red-50 text-red-600 p-4 rounded-lg border border-red-100 text-sm">{error}</div>}

          <div className="p-8">
            {activeTab === 'details' && (
              <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div><label className="text-sm font-semibold text-slate-700">Course Title *</label><input type="text" name="title" required className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="e.g. Complete Web Development" value={form.title} onChange={handleChange} /></div>
                  <div><label className="text-sm font-semibold text-slate-700">Subject *</label><select name="subject" required className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200 bg-white" value={form.subject} onChange={handleChange}><option value="">Select</option>{SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                </div>
                <div className="grid md:grid-cols-3 gap-6">
                  <div><label className="text-sm font-semibold text-slate-700">Price *</label><input type="number" name="price" min="0" className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200" placeholder="0 = Free" value={form.price} onChange={handleChange} /></div>
                  <div><label className="text-sm font-semibold text-slate-700">Currency</label><select name="currency" className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200 bg-white" value={form.currency} onChange={handleChange}>{CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                  <div><label className="text-sm font-semibold text-slate-700">Level</label><select name="level" className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200 bg-white" value={form.level} onChange={handleChange}>{LEVELS.map(l => <option key={l} value={l}>{l}</option>)}</select></div>
                </div>
                <div><label className="text-sm font-semibold text-slate-700">Description *</label><textarea name="description" rows={4} className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200" placeholder="What will students learn?" value={form.description} onChange={handleChange} /></div>
                <div><label className="text-sm font-semibold text-slate-700">What You Will Learn</label><textarea name="whatYouLearn" rows={3} className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200" placeholder="One learning outcome per line" value={form.whatYouLearn} onChange={handleChange} /></div>
                <div><label className="text-sm font-semibold text-slate-700">Requirements</label><textarea name="requirements" rows={3} className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200" placeholder="One prerequisite per line" value={form.requirements} onChange={handleChange} /></div>
                <div><label className="text-sm font-semibold text-slate-700">Tags</label><input type="text" name="tags" className="mt-1 w-full px-4 py-3 rounded-xl border border-slate-200" placeholder="Comma-separated tags" value={form.tags} onChange={handleChange} /></div>
              </div>
            )}

            {activeTab === 'content' && <CourseBuilder sections={sections} onChange={setSections} />}

            {activeTab === 'settings' && (
              <div className="space-y-6 max-w-lg">
                <div className="p-4 bg-amber-50 rounded-xl border border-amber-100">
                  <h4 className="font-medium text-amber-800">Course Status</h4>
                  <p className="text-sm text-amber-600 mt-1">Save as draft to continue editing, or publish to make it available to learners.</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h4 className="font-medium text-slate-700">Summary</h4>
                  <div className="mt-2 space-y-1 text-sm text-slate-600">
                    <p>Sections: {sections.length}</p>
                    <p>Lessons: {sections.reduce((s, sec) => s + sec.lessons.length, 0)}</p>
                    <p>Total Duration: {sections.reduce((s, sec) => s + sec.lessons.reduce((ls, l) => ls + l.estimatedMinutes, 0), 0)} minutes</p>
                    <p>Price: {form.price || '0'} {form.currency}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 px-8 py-4 border-t border-slate-100">
            <button type="button" onClick={() => handleSubmit('draft')} disabled={loading} className="px-6 py-2.5 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition disabled:opacity-50 flex items-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <Save className="w-4 h-4" /> Save Draft
            </button>
            <button type="button" onClick={() => handleSubmit('published')} disabled={loading} className="px-6 py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition disabled:opacity-50 flex items-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <Eye className="w-4 h-4" /> Publish
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
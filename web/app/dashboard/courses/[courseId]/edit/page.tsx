'use client';

import { useState, useEffect, use, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { db, auth, storage } from '@/lib/firebase';
import { doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { onAuthStateChanged } from 'firebase/auth';
import Navbar from '@/components/layout/Navbar';
import { ArrowLeft, Save, Loader2, Trash2, Plus, X, Upload, Video } from 'lucide-react';
import Link from 'next/link';

const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Hindi', 'Malayalam', 'Social Science', 'Computer Science', 'Economics', 'Accountancy'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'General'];
const BOARDS = ['CBSE', 'Kerala State Board', 'ICSE', 'Other'];
const PRICE_TYPES = ['Monthly', 'Yearly'];
const TYPES = ['live', 'recorded', 'hybrid'] as const;
const MODES = ['one-on-one', 'batch'] as const;

interface VideoItem {
  title: string;
  url: string;
  fileName: string;
  size: number;
  isFree: boolean;
}

interface UploadingVideo {
  file: File;
  title: string;
  progress: number;
}

export default function EditCoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [uid, setUid] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [customSubjects, setCustomSubjects] = useState<string[]>([]);
  const [showNewSubject, setShowNewSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const allSubjects = [...SUBJECTS, ...customSubjects];

  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [uploadingVideos, setUploadingVideos] = useState<UploadingVideo[]>([]);
  const [videoTitle, setVideoTitle] = useState('');

  const [formData, setFormData] = useState({
    title: '', subject: '', price: '', priceType: 'Monthly', description: '', level: 'General',
    board: 'CBSE', maxStudents: '30', schedule: '', duration: '60', isActive: true,
    type: 'recorded' as string, mode: 'batch' as string,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) { router.push('/login'); return; }
      setUid(user.uid);
      try {
        const docSnap = await getDoc(doc(db, 'classes', courseId));
        if (!docSnap.exists()) { setError('Course not found'); setLoading(false); return; }
        const data = docSnap.data();
        if (data.teacherId !== user.uid) { setError('Unauthorized'); setLoading(false); return; }

        if (data.subject && !SUBJECTS.includes(data.subject)) {
          setCustomSubjects([data.subject]);
        }

        setFormData({
          title: data.title || '', subject: data.subject || '', price: data.price?.toString() || '0',
          priceType: data.priceType || 'Monthly',
          description: data.description || '', level: data.level || 'General', board: data.board || 'CBSE',
          maxStudents: data.maxStudents?.toString() || '30', schedule: data.schedule || '',
          duration: data.duration?.toString() || '60', isActive: data.isActive !== false,
          type: data.type || 'recorded', mode: data.mode || 'batch',
        });

        if (data.videos && Array.isArray(data.videos)) {
          setVideos(data.videos);
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [courseId, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setFormData({ ...formData, [name]: (e.target as HTMLInputElement).checked });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const addNewSubject = () => {
    const name = newSubjectName.trim();
    if (name) {
      if (!allSubjects.includes(name)) setCustomSubjects(prev => [...prev, name]);
      setFormData(prev => ({ ...prev, subject: name }));
    }
    setNewSubjectName('');
    setShowNewSubject(false);
  };

  const handleVideoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !uid) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 500 * 1024 * 1024) {
        setError(`File "${file.name}" exceeds 500MB limit`);
        continue;
      }

      const title = videoTitle || file.name.replace(/\.[^/.]+$/, '');
      const uploadItem: UploadingVideo = { file, title, progress: 0 };
      setUploadingVideos(prev => [...prev, uploadItem]);

      const storageRef = ref(storage, `courses/${uid}/${Date.now()}_${file.name}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          setUploadingVideos(prev => prev.map(v => v.file === file ? { ...v, progress } : v));
        },
        (err) => {
          setError(`Upload failed: ${err.message}`);
          setUploadingVideos(prev => prev.filter(v => v.file !== file));
        },
        async () => {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          setVideos(prev => [...prev, { title, url, fileName: file.name, size: file.size, isFree: false }]);
          setUploadingVideos(prev => prev.filter(v => v.file !== file));
        }
      );
    }

    setVideoTitle('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeVideo = (index: number) => {
    setVideos(prev => prev.filter((_, i) => i !== index));
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingVideos.length > 0) { setError('Please wait for video uploads to complete'); return; }
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await updateDoc(doc(db, 'classes', courseId), {
        title: formData.title.trim(), subject: formData.subject,
        price: parseFloat(formData.price) || 0, priceType: formData.priceType,
        description: formData.description.trim(), level: formData.level, board: formData.board,
        maxStudents: parseInt(formData.maxStudents) || 30, schedule: formData.schedule.trim(),
        duration: parseInt(formData.duration) || 60, isActive: formData.isActive,
        type: formData.type, mode: formData.mode,
        videos: videos.map(v => ({ title: v.title, url: v.url, fileName: v.fileName, size: v.size, isFree: v.isFree })),
        updatedAt: new Date().toISOString(),
      });
      setMessage('Course updated successfully!');
    } catch (err: any) {
      setError(err.message || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this course? This cannot be undone.')) return;
    try {
      await deleteDoc(doc(db, 'classes', courseId));
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex justify-center items-center bg-slate-50"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/dashboard" className="flex items-center text-slate-500 hover:text-primary mb-6 transition">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </Link>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
          <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-100">
            <h1 className="text-2xl font-bold text-slate-900">Edit Course</h1>
            <button onClick={handleDelete} className="flex items-center gap-1 px-4 py-2 text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition text-sm font-bold">
              <Trash2 className="w-4 h-4" /> Delete
            </button>
          </div>

          {error && <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6 border border-red-100 text-sm">{error}</div>}
          {message && <div className="bg-green-50 text-green-600 p-4 rounded-lg mb-6 border border-green-100 text-sm">{message}</div>}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Course Title *</label>
                <input type="text" name="title" required className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition" value={formData.title} onChange={handleChange} />
              </div>

              {/* Subject with Add New */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Subject *</label>
                {showNewSubject ? (
                  <div className="flex gap-2">
                    <input type="text" value={newSubjectName} onChange={e => setNewSubjectName(e.target.value)} placeholder="New subject name" className="flex-1 px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition text-sm" autoFocus onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addNewSubject(); } else if (e.key === 'Escape') { setNewSubjectName(''); setShowNewSubject(false); } }} />
                    <button type="button" onClick={addNewSubject} className="px-4 py-3 bg-secondary text-white rounded-xl text-sm font-bold hover:bg-accent-dark transition">Add</button>
                    <button type="button" onClick={() => { setNewSubjectName(''); setShowNewSubject(false); }} className="px-2 py-3 text-slate-400 hover:text-slate-600 transition"><X className="w-5 h-5" /></button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <select name="subject" required className="flex-1 px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition bg-white" value={formData.subject} onChange={handleChange}>
                      <option value="">Select</option>
                      {allSubjects.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button type="button" onClick={() => setShowNewSubject(true)} title="Add new subject" className="px-3 py-3 border border-slate-200 rounded-xl text-secondary hover:bg-accent-light/20 hover:border-secondary transition"><Plus className="w-5 h-5" /></button>
                  </div>
                )}
              </div>
            </div>

            {/* Price row with type */}
            <div className="grid md:grid-cols-4 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Price ({"₹"})</label>
                <input type="number" name="price" min="0" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition" value={formData.price} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Billing</label>
                <select name="priceType" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition bg-white" value={formData.priceType} onChange={handleChange}>
                  {PRICE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Level</label>
                <select name="level" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition bg-white" value={formData.level} onChange={handleChange}>
                  {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Board</label>
                <select name="board" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition bg-white" value={formData.board} onChange={handleChange}>
                  {BOARDS.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Max Students</label>
                <input type="number" name="maxStudents" min="1" max="100" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition" value={formData.maxStudents} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Duration (min)</label>
                <input type="number" name="duration" min="15" max="180" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition" value={formData.duration} onChange={handleChange} />
              </div>
            </div>

            {/* Type & Mode */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Type</label>
                <select name="type" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition bg-white" value={formData.type} onChange={handleChange}>
                  {TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Mode</label>
                <select name="mode" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition bg-white" value={formData.mode} onChange={handleChange}>
                  {MODES.map(m => <option key={m} value={m}>{m === 'one-on-one' ? 'One-on-One' : 'Batch'}</option>)}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Schedule</label>
              <input type="text" name="schedule" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition" placeholder="e.g. Mon, Wed, Fri 4:00 PM" value={formData.schedule} onChange={handleChange} />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Description</label>
              <textarea name="description" rows={4} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition" value={formData.description} onChange={handleChange} />
            </div>

            {/* Recorded Videos Section */}
            <div className="space-y-4 pt-2">
              <div>
                <label className="text-sm font-semibold text-slate-700">Recorded Videos</label>
                <p className="text-xs text-slate-400 mt-0.5">Upload pre-recorded lessons for this course (optional)</p>
              </div>

              {videos.length > 0 && (
                <div className="space-y-2">
                  {videos.map((v, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <Video className="w-5 h-5 text-primary flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">{v.title}</p>
                        <p className="text-xs text-slate-400">{v.fileName} &bull; {formatSize(v.size)}</p>
                      </div>
                      <button type="button" onClick={() => setVideos(prev => prev.map((vid, idx) => idx === i ? { ...vid, isFree: !vid.isFree } : vid))} className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${v.isFree ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-slate-200 text-slate-500 border border-slate-300'}`}>{v.isFree ? 'Free Preview' : 'Paid'}</button>
                      <button type="button" onClick={() => removeVideo(i)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              )}

              {uploadingVideos.map((v, i) => (
                <div key={i} className="p-3 bg-blue-50 rounded-xl border border-blue-100">
                  <div className="flex items-center gap-3 mb-2">
                    <Loader2 className="w-4 h-4 text-blue-500 animate-spin flex-shrink-0" />
                    <span className="text-sm text-blue-700 truncate flex-1">{v.title}</span>
                    <span className="text-xs font-semibold text-blue-600">{v.progress}%</span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-1.5">
                    <div className="bg-blue-500 h-1.5 rounded-full transition-all" style={{ width: `${v.progress}%` }} />
                  </div>
                </div>
              ))}

              <div className="flex gap-2">
                <input type="text" value={videoTitle} onChange={e => setVideoTitle(e.target.value)} placeholder="Video title (optional)" className="flex-1 px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition text-sm" />
                <input type="file" ref={fileInputRef} accept="video/*" className="hidden" onChange={handleVideoSelect} />
                <button type="button" onClick={() => fileInputRef.current?.click()} className="px-4 py-3 border-2 border-dashed border-slate-300 rounded-xl text-slate-500 hover:border-primary hover:text-primary hover:bg-primary/5 transition flex items-center gap-2 text-sm font-semibold whitespace-nowrap">
                  <Upload className="w-4 h-4" /> Upload Video
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input type="checkbox" name="isActive" id="isActive" checked={formData.isActive} onChange={handleChange} className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary" />
              <label htmlFor="isActive" className="text-sm font-medium text-slate-700">Course is active and visible to students</label>
            </div>

            <div className="pt-4 flex justify-end gap-3">
              <Link href="/dashboard" className="px-6 py-3 text-slate-600 font-bold rounded-xl hover:bg-slate-100 transition">Cancel</Link>
              <button type="submit" disabled={saving || uploadingVideos.length > 0} className="px-8 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition shadow-lg shadow-primary/20 flex items-center gap-2 disabled:opacity-70">
                {saving ? <><Loader2 className="w-5 h-5 animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> Save Changes</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}

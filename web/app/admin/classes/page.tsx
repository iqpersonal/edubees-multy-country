'use client';

import { useEffect, useState, useCallback } from 'react';
import { db } from '@/lib/firebase';
import {
  collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, orderBy, Timestamp
} from 'firebase/firestore';
import {
  GraduationCap, Plus, Search, X, Edit2, Trash2, Video, Radio,
  Calendar, Clock, Users, BookOpen, Filter, ChevronDown, Save, AlertCircle
} from 'lucide-react';

interface ClassSession {
  id: string;
  title: string;
  description: string;
  subject: string;
  board: string;
  standard: string;
  teacherId: string;
  teacherName: string;
  type: 'live' | 'recorded' | 'hybrid';
  mode: 'one-on-one' | 'batch';
  status: 'draft' | 'scheduled' | 'live' | 'completed' | 'cancelled';
  maxStudents: number;
  enrolledCount: number;
  scheduledAt: string;
  duration: number; // minutes
  price: number;
  currency: string;
  recordingUrl?: string;
  createdAt: string;
}

const BOARDS = ['CBSE', 'Kerala State Board'];
const STANDARDS = ['1','2','3','4','5','6','7','8','9','10','11','12'];
const SUBJECTS = ['Mathematics','Physics','Chemistry','Biology','English','Hindi','Social Science','Malayalam','Computer Science','Economics','Accountancy'];
const STATUSES = ['draft','scheduled','live','completed','cancelled'] as const;
const TYPES = ['live','recorded','hybrid'] as const;
const MODES = ['one-on-one','batch'] as const;

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  scheduled: 'bg-blue-100 text-blue-700',
  live: 'bg-red-100 text-red-700',
  completed: 'bg-accent-light/30 text-primary-dark',
  cancelled: 'bg-orange-100 text-orange-700',
};

const TYPE_ICONS: Record<string, any> = {
  live: Radio,
  recorded: Video,
  hybrid: GraduationCap,
};

const emptyForm = {
  title: '', description: '', subject: '', board: '', standard: '',
  teacherId: '', teacherName: '', type: 'live' as ClassSession['type'], mode: 'batch' as ClassSession['mode'],
  status: 'draft' as ClassSession['status'], maxStudents: 30, duration: 60, price: 0, currency: 'INR',
  scheduledAt: '',
};

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [customSubjects, setCustomSubjects] = useState<string[]>([]);
  const [showNewSubject, setShowNewSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');

  const allSubjects = [...SUBJECTS, ...customSubjects];

  const fetchData = useCallback(async () => {
    try {
      const [classSnap, teacherSnap] = await Promise.all([
        getDocs(query(collection(db, 'classes'), orderBy('createdAt', 'desc'))),
        getDocs(collection(db, 'users')),
      ]);
      setClasses(classSnap.docs.map(d => ({ id: d.id, ...d.data() } as ClassSession)));
      setTeachers(teacherSnap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((u: any) => u.role === 'teacher' || u.role === 'admin' || u.role === 'super-admin')
      );
    } catch (err) {
      console.error('Error fetching classes:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filtered = classes.filter(c => {
    const matchSearch = !search || c.title.toLowerCase().includes(search.toLowerCase())
      || c.subject.toLowerCase().includes(search.toLowerCase())
      || c.teacherName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || c.status === filterStatus;
    const matchType = filterType === 'all' || c.type === filterType;
    return matchSearch && matchStatus && matchType;
  });

  const stats = {
    total: classes.length,
    live: classes.filter(c => c.status === 'live').length,
    scheduled: classes.filter(c => c.status === 'scheduled').length,
    completed: classes.filter(c => c.status === 'completed').length,
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError('');
  };

  const openEdit = (cls: ClassSession) => {
    setEditingId(cls.id);
    setForm({
      title: cls.title, description: cls.description, subject: cls.subject,
      board: cls.board, standard: cls.standard, teacherId: cls.teacherId,
      teacherName: cls.teacherName, type: cls.type, mode: cls.mode,
      status: cls.status, maxStudents: cls.maxStudents, duration: cls.duration,
      price: cls.price, currency: cls.currency || 'INR',
      scheduledAt: cls.scheduledAt ? cls.scheduledAt.slice(0, 16) : '',
    });
    setShowForm(true);
    setError('');
  };

  const handleSave = async () => {
    if (!form.title || !form.subject || !form.board) {
      setError('Title, subject, and board are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const data = {
        ...form,
        scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : '',
        updatedAt: new Date().toISOString(),
      };
      if (editingId) {
        await updateDoc(doc(db, 'classes', editingId), data);
      } else {
        await addDoc(collection(db, 'classes'), {
          ...data,
          enrolledCount: 0,
          createdAt: new Date().toISOString(),
        });
      }
      setShowForm(false);
      await fetchData();
    } catch (err: any) {
      setError(err.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this class? This cannot be undone.')) return;
    try {
      await deleteDoc(doc(db, 'classes', id));
      setClasses(prev => prev.filter(c => c.id !== id));
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const handleTeacherChange = (teacherId: string) => {
    const teacher = teachers.find(t => t.id === teacherId);
    setForm(prev => ({
      ...prev,
      teacherId,
      teacherName: teacher?.name || teacher?.email || '',
    }));
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-secondary" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Courses</h1>
          <p className="text-slate-500 text-sm mt-1">Manage live and recorded class sessions</p>
        </div>
        <button onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 bg-secondary text-white rounded-lg hover:bg-primary-dark transition font-medium text-sm">
          <Plus className="w-4 h-4" /> New Class
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Courses', value: stats.total, icon: GraduationCap, color: 'bg-slate-50 text-slate-700' },
          { label: 'Live Now', value: stats.live, icon: Radio, color: 'bg-red-50 text-red-700' },
          { label: 'Scheduled', value: stats.scheduled, icon: Calendar, color: 'bg-blue-50 text-blue-700' },
          { label: 'Completed', value: stats.completed, icon: BookOpen, color: 'bg-accent-light/20 text-primary-dark' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <div className={`p-2 rounded-lg ${s.color}`}><s.icon className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{s.value}</p>
              <p className="text-xs text-slate-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title, subject, teacher..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
          />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
          <option value="all">All Status</option>
          {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
        <select value={filterType} onChange={e => setFilterType(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
          <option value="all">All Types</option>
          {TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Class</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Subject</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Teacher</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Type</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Status</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Schedule</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Students</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                  {search || filterStatus !== 'all' || filterType !== 'all' ? 'No courses match your filters.' : 'No classes yet. Create the first one!'}
                </td></tr>
              ) : filtered.map(cls => {
                const TypeIcon = TYPE_ICONS[cls.type] || GraduationCap;
                return (
                  <tr key={cls.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{cls.title}</div>
                      <div className="text-xs text-slate-400">{cls.board} - Std {cls.standard}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{cls.subject}</td>
                    <td className="px-4 py-3 text-slate-600">{cls.teacherName || '�'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                        <TypeIcon className="w-3.5 h-3.5" /> {cls.type}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[cls.status] || 'bg-slate-100 text-slate-700'}`}>
                        {cls.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {cls.scheduledAt ? new Date(cls.scheduledAt).toLocaleString() : '�'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {cls.enrolledCount || 0}/{cls.maxStudents || '8'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => openEdit(cls)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-secondary transition">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(cls.id)} className="p-1.5 rounded hover:bg-red-50 text-slate-400 hover:text-red-600 transition ml-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-start justify-center pt-10 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 mb-10">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">{editingId ? 'Edit Class' : 'Create New Class'}</h2>
              <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-slate-100"><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {error && <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm"><AlertCircle className="w-4 h-4" /> {error}</div>}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title *</label>
                <input type="text" value={form.title} onChange={e => setForm(p => ({...p, title: e.target.value}))} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary" placeholder="e.g. CBSE Class 10 Physics � Light" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea value={form.description} onChange={e => setForm(p => ({...p, description: e.target.value}))} rows={2} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Board *</label>
                  <select value={form.board} onChange={e => setForm(p => ({...p, board: e.target.value}))} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                    <option value="">Select board</option>
                    {BOARDS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Standard</label>
                  <select value={form.standard} onChange={e => setForm(p => ({...p, standard: e.target.value}))} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                    <option value="">Select</option>
                    {STANDARDS.map(s => <option key={s} value={s}>Std {s}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Subject *</label>
                  {showNewSubject ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newSubjectName}
                        onChange={e => setNewSubjectName(e.target.value)}
                        placeholder="New subject name"
                        className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
                        autoFocus
                        onKeyDown={e => {
                          if (e.key === 'Enter' && newSubjectName.trim()) {
                            const name = newSubjectName.trim();
                            if (!allSubjects.includes(name)) {
                              setCustomSubjects(prev => [...prev, name]);
                            }
                            setForm(p => ({ ...p, subject: name }));
                            setNewSubjectName('');
                            setShowNewSubject(false);
                          } else if (e.key === 'Escape') {
                            setNewSubjectName('');
                            setShowNewSubject(false);
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const name = newSubjectName.trim();
                          if (name) {
                            if (!allSubjects.includes(name)) {
                              setCustomSubjects(prev => [...prev, name]);
                            }
                            setForm(p => ({ ...p, subject: name }));
                          }
                          setNewSubjectName('');
                          setShowNewSubject(false);
                        }}
                        className="px-3 py-2 bg-secondary text-white rounded-lg text-sm hover:bg-primary-dark transition"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => { setNewSubjectName(''); setShowNewSubject(false); }}
                        className="px-2 py-2 text-slate-400 hover:text-slate-600 transition"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <select value={form.subject} onChange={e => setForm(p => ({...p, subject: e.target.value}))} className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                        <option value="">Select subject</option>
                        {allSubjects.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <button
                        type="button"
                        onClick={() => setShowNewSubject(true)}
                        title="Add new subject"
                        className="px-2.5 py-2 border border-slate-200 rounded-lg text-secondary hover:bg-accent-light/20 hover:border-accent-light transition"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Teacher</label>
                  <select value={form.teacherId} onChange={e => handleTeacherChange(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                    <option value="">Select teacher</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.name || t.email}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                  <select value={form.type} onChange={e => setForm(p => ({...p, type: e.target.value as any}))} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                    {TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Mode</label>
                  <select value={form.mode} onChange={e => setForm(p => ({...p, mode: e.target.value as any}))} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                    {MODES.map(m => <option key={m} value={m}>{m === 'one-on-one' ? 'One-on-One' : 'Batch'}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                  <select value={form.status} onChange={e => setForm(p => ({...p, status: e.target.value as any}))} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                    {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Max Students</label>
                  <input type="number" min={1} value={form.maxStudents} onChange={e => setForm(p => ({...p, maxStudents: +e.target.value}))} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Duration (min)</label>
                  <input type="number" min={15} step={15} value={form.duration} onChange={e => setForm(p => ({...p, duration: +e.target.value}))} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Price (?)</label>
                  <input type="number" min={0} value={form.price} onChange={e => setForm(p => ({...p, price: +e.target.value}))} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Scheduled At</label>
                <input type="datetime-local" value={form.scheduledAt} onChange={e => setForm(p => ({...p, scheduledAt: e.target.value}))} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-3 p-5 border-t border-slate-100">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg hover:bg-slate-100 transition">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium bg-secondary text-white rounded-lg hover:bg-primary-dark transition disabled:opacity-50">
                <Save className="w-4 h-4" /> {saving ? 'Saving...' : editingId ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

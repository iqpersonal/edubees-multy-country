'use client';

import { useEffect, useState, useCallback } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, updateDoc, query, where } from 'firebase/firestore';
import {
  GraduationCap, Search, CheckCircle, XCircle, Clock, Eye,
  UserCheck, UserX, Mail, Calendar, Shield, ChevronDown, X, BookOpen, AlertCircle
} from 'lucide-react';

interface Teacher {
  id: string;
  name: string;
  email: string;
  role: string;
  verified: boolean;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  subjects?: string[];
  curriculums?: string[];
  education?: string;
  yearsOfExperience?: number;
  bio?: string;
  mobileNumber?: string;
  createdAt: string;
}

const VERIFICATION_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  verified: 'bg-accent-light/30 text-primary-dark',
  rejected: 'bg-red-100 text-red-700',
};

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [tab, setTab] = useState<'teachers' | 'applications'>('teachers');

  const fetchData = useCallback(async () => {
    try {
      const [usersSnap, appsSnap] = await Promise.all([
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'teacher_applications')),
      ]);

      const allUsers = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const teacherUsers = allUsers.filter((u: any) => u.role === 'teacher') as Teacher[];

      // Merge verification status
      const enriched = teacherUsers.map(t => ({
        ...t,
        verificationStatus: t.verificationStatus || (t.verified ? 'verified' : 'pending'),
      }));

      setTeachers(enriched);
      setApplications(appsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error('Error fetching teachers:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleVerify = async (id: string, status: 'verified' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'users', id), {
        verified: status === 'verified',
        verificationStatus: status,
        updatedAt: new Date().toISOString(),
      });
      setTeachers(prev => prev.map(t =>
        t.id === id ? { ...t, verified: status === 'verified', verificationStatus: status } : t
      ));
      if (selectedTeacher?.id === id) {
        setSelectedTeacher(prev => prev ? { ...prev, verified: status === 'verified', verificationStatus: status } : null);
      }
    } catch (err) {
      console.error('Verification update failed:', err);
    }
  };

  const handleApproveApplication = async (app: any) => {
    try {
      // Update user role to teacher
      const usersSnap = await getDocs(query(collection(db, 'users'), where('email', '==', app.email)));
      if (!usersSnap.empty) {
        const userDoc = usersSnap.docs[0];
        await updateDoc(doc(db, 'users', userDoc.id), {
          role: 'teacher',
          verified: true,
          verificationStatus: 'verified',
          subjects: app.selectedSubjects || [],
          curriculums: app.selectedCurriculums || [],
          education: app.education || '',
          yearsOfExperience: app.yearsOfExperience || 0,
          updatedAt: new Date().toISOString(),
        });
      }
      // Update application status
      await updateDoc(doc(db, 'teacher_applications', app.id), {
        status: 'approved',
        reviewedAt: new Date().toISOString(),
      });
      await fetchData();
    } catch (err) {
      console.error('Approve application failed:', err);
    }
  };

  const handleRejectApplication = async (app: any) => {
    try {
      await updateDoc(doc(db, 'teacher_applications', app.id), {
        status: 'rejected',
        reviewedAt: new Date().toISOString(),
      });
      setApplications(prev => prev.map(a => a.id === app.id ? { ...a, status: 'rejected' } : a));
    } catch (err) {
      console.error('Reject application failed:', err);
    }
  };

  const filteredTeachers = teachers.filter(t => {
    const matchSearch = !search || t.name?.toLowerCase().includes(search.toLowerCase()) || t.email?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || t.verificationStatus === filterStatus;
    return matchSearch && matchStatus;
  });

  const stats = {
    total: teachers.length,
    verified: teachers.filter(t => t.verificationStatus === 'verified').length,
    pending: teachers.filter(t => t.verificationStatus === 'pending').length,
    rejected: teachers.filter(t => t.verificationStatus === 'rejected').length,
    applications: applications.filter(a => a.status !== 'approved' && a.status !== 'rejected').length,
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-secondary" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Teachers</h1>
        <p className="text-slate-500 text-sm mt-1">Manage teacher profiles, verification, and applications</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Teachers', value: stats.total, icon: GraduationCap, color: 'bg-slate-50 text-slate-700' },
          { label: 'Verified', value: stats.verified, icon: CheckCircle, color: 'bg-accent-light/20 text-primary-dark' },
          { label: 'Pending', value: stats.pending, icon: Clock, color: 'bg-yellow-50 text-yellow-700' },
          { label: 'Rejected', value: stats.rejected, icon: XCircle, color: 'bg-red-50 text-red-700' },
          { label: 'Applications', value: stats.applications, icon: Mail, color: 'bg-blue-50 text-blue-700' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <div className={`p-2 rounded-lg ${s.color}`}><s.icon className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{s.value}</p>
              <p className="text-xs text-slate-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-lg p-1 w-fit">
        <button onClick={() => setTab('teachers')} className={`px-4 py-2 rounded-md text-sm font-medium transition ${tab === 'teachers' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
          Teachers ({teachers.length})
        </button>
        <button onClick={() => setTab('applications')} className={`px-4 py-2 rounded-md text-sm font-medium transition ${tab === 'applications' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
          Applications {stats.applications > 0 && <span className="ml-1 px-1.5 py-0.5 bg-red-500 text-white rounded-full text-xs">{stats.applications}</span>}
        </button>
      </div>

      {tab === 'teachers' ? (
        <>
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="text" placeholder="Search by name or email..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary" />
            </div>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
              <option value="all">All Status</option>
              <option value="verified">Verified</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold text-slate-600">Teacher</th>
                    <th className="text-left px-4 py-3 font-semibold text-slate-600">Subjects</th>
                    <th className="text-left px-4 py-3 font-semibold text-slate-600">Experience</th>
                    <th className="text-left px-4 py-3 font-semibold text-slate-600">Status</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTeachers.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-12 text-center text-slate-400">No teachers found.</td></tr>
                  ) : filteredTeachers.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-accent-light/30 flex items-center justify-center text-primary-dark font-bold text-sm">
                            {(t.name || t.email || '?').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-medium text-slate-900">{t.name || 'Unnamed'}</div>
                            <div className="text-xs text-slate-400">{t.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(t.subjects || []).slice(0, 3).map(s => (
                            <span key={s} className="px-2 py-0.5 bg-slate-100 rounded text-xs text-slate-600">{s}</span>
                          ))}
                          {(t.subjects || []).length > 3 && <span className="text-xs text-slate-400">+{t.subjects!.length - 3}</span>}
                          {(!t.subjects || t.subjects.length === 0) && <span className="text-xs text-slate-400">�</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{t.yearsOfExperience ? t.yearsOfExperience + ' yrs' : '�'}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${VERIFICATION_COLORS[t.verificationStatus] || 'bg-slate-100 text-slate-700'}`}>
                          {t.verificationStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1">
                        <button onClick={() => setSelectedTeacher(t)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-secondary transition" title="View Details">
                          <Eye className="w-4 h-4" />
                        </button>
                        {t.verificationStatus !== 'verified' && (
                          <button onClick={() => handleVerify(t.id, 'verified')} className="p-1.5 rounded hover:bg-accent-light/20 text-slate-400 hover:text-secondary transition" title="Approve">
                            <UserCheck className="w-4 h-4" />
                          </button>
                        )}
                        {t.verificationStatus !== 'rejected' && (
                          <button onClick={() => handleVerify(t.id, 'rejected')} className="p-1.5 rounded hover:bg-red-50 text-slate-400 hover:text-red-600 transition" title="Reject">
                            <UserX className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Applications Tab */
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Applicant</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Education</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Subjects</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Status</th>
                  <th className="text-right px-4 py-3 font-semibold text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-12 text-center text-slate-400">No applications yet.</td></tr>
                ) : applications.map(app => (
                  <tr key={app.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{app.fullName || 'Unknown'}</div>
                      <div className="text-xs text-slate-400">{app.email}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 text-xs">{app.education || '�'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(app.selectedSubjects || []).slice(0, 3).map((s: string) => (
                          <span key={s} className="px-2 py-0.5 bg-slate-100 rounded text-xs text-slate-600">{s}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        app.status === 'approved' ? 'bg-accent-light/30 text-primary-dark' :
                        app.status === 'rejected' ? 'bg-red-100 text-red-700' :
                        'bg-yellow-100 text-yellow-700'
                      }`}>
                        {app.status || 'pending'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      {app.status !== 'approved' && app.status !== 'rejected' && (
                        <>
                          <button onClick={() => handleApproveApplication(app)} className="px-3 py-1 text-xs font-medium bg-accent-light/30 text-primary-dark rounded-lg hover:bg-accent-light/30 transition">Approve</button>
                          <button onClick={() => handleRejectApplication(app)} className="px-3 py-1 text-xs font-medium bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition ml-1">Reject</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Teacher Detail Modal */}
      {selectedTeacher && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-start justify-center pt-10 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 mb-10">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Teacher Details</h2>
              <button onClick={() => setSelectedTeacher(null)} className="p-1.5 rounded-lg hover:bg-slate-100"><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-accent-light/30 flex items-center justify-center text-primary-dark font-bold text-xl">
                  {(selectedTeacher.name || selectedTeacher.email || '?').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{selectedTeacher.name || 'Unnamed'}</h3>
                  <p className="text-sm text-slate-500">{selectedTeacher.email}</p>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${VERIFICATION_COLORS[selectedTeacher.verificationStatus]}`}>
                    {selectedTeacher.verificationStatus}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-400 text-xs mb-1">Education</p>
                  <p className="text-slate-700 font-medium">{selectedTeacher.education || '�'}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Experience</p>
                  <p className="text-slate-700 font-medium">{selectedTeacher.yearsOfExperience ? selectedTeacher.yearsOfExperience + ' years' : '�'}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Phone</p>
                  <p className="text-slate-700 font-medium">{selectedTeacher.mobileNumber || '�'}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Joined</p>
                  <p className="text-slate-700 font-medium">{selectedTeacher.createdAt ? new Date(selectedTeacher.createdAt).toLocaleDateString() : '�'}</p>
                </div>
              </div>

              {selectedTeacher.subjects && selectedTeacher.subjects.length > 0 && (
                <div>
                  <p className="text-slate-400 text-xs mb-2">Subjects</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTeacher.subjects.map(s => (
                      <span key={s} className="px-2.5 py-1 bg-accent-light/20 text-primary-dark rounded-lg text-xs font-medium">{s}</span>
                    ))}
                  </div>
                </div>
              )}

              {selectedTeacher.curriculums && selectedTeacher.curriculums.length > 0 && (
                <div>
                  <p className="text-slate-400 text-xs mb-2">Curriculums</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTeacher.curriculums.map(c => (
                      <span key={c} className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg text-xs font-medium">{c}</span>
                    ))}
                  </div>
                </div>
              )}

              {selectedTeacher.bio && (
                <div>
                  <p className="text-slate-400 text-xs mb-1">Bio</p>
                  <p className="text-sm text-slate-600">{selectedTeacher.bio}</p>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                {selectedTeacher.verificationStatus !== 'verified' && (
                  <button onClick={() => handleVerify(selectedTeacher.id, 'verified')} className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-secondary text-white rounded-lg hover:bg-primary-dark transition text-sm font-medium">
                    <UserCheck className="w-4 h-4" /> Verify Teacher
                  </button>
                )}
                {selectedTeacher.verificationStatus !== 'rejected' && (
                  <button onClick={() => handleVerify(selectedTeacher.id, 'rejected')} className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition text-sm font-medium">
                    <UserX className="w-4 h-4" /> Reject
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

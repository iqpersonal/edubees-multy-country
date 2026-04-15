'use client';

import { useEffect, useState, useCallback } from 'react';
import { collection, getDocs, addDoc, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  BookOpen, ChevronRight, ChevronDown, Plus,
  Layers, GraduationCap, FileText, Loader2, AlertCircle
} from 'lucide-react';

interface Topic { id: string; title: string; order: number; }
interface Subject { id: string; name: string; topics: Topic[]; }
interface Standard { id: string; name: string; subjects: Subject[]; }
interface Board { id: string; name: string; standards: Standard[]; }

export default function SyllabusAdminPage() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedBoards, setExpandedBoards] = useState<Set<string>>(new Set());
  const [expandedStandards, setExpandedStandards] = useState<Set<string>>(new Set());
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(new Set());
  const [showAddTopic, setShowAddTopic] = useState<string | null>(null);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [addingTopic, setAddingTopic] = useState(false);

  const fetchSyllabusTree = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const boardsSnap = await getDocs(collection(db, 'boards'));
      const boardsList: Board[] = [];
      for (const boardDoc of boardsSnap.docs) {
        const stdsSnap = await getDocs(query(collection(db, 'boards', boardDoc.id, 'standards'), orderBy('name')));
        const standards: Standard[] = [];
        for (const stdDoc of stdsSnap.docs) {
          const subjsSnap = await getDocs(collection(db, 'boards', boardDoc.id, 'standards', stdDoc.id, 'subjects'));
          const subjects: Subject[] = [];
          for (const subjDoc of subjsSnap.docs) {
            const topicsSnap = await getDocs(query(collection(db, 'boards', boardDoc.id, 'standards', stdDoc.id, 'subjects', subjDoc.id, 'topics'), orderBy('order')));
            const topics: Topic[] = topicsSnap.docs.map(t => ({ id: t.id, title: t.data().title, order: t.data().order ?? 0 }));
            subjects.push({ id: subjDoc.id, name: subjDoc.data().name, topics });
          }
          standards.push({ id: stdDoc.id, name: stdDoc.data().name, subjects });
        }
        boardsList.push({ id: boardDoc.id, name: boardDoc.data().name, standards });
      }
      setBoards(boardsList);
    } catch (err: any) {
      setError(err.message || 'Failed to load syllabus data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSyllabusTree(); }, [fetchSyllabusTree]);

  const toggle = (set: Set<string>, setFn: React.Dispatch<React.SetStateAction<Set<string>>>, key: string) => {
    const next = new Set(set);
    if (next.has(key)) next.delete(key); else next.add(key);
    setFn(next);
  };

  const handleAddTopic = async (boardId: string, stdId: string, subjId: string) => {
    if (!newTopicTitle.trim()) return;
    setAddingTopic(true);
    try {
      const topicsRef = collection(db, 'boards', boardId, 'standards', stdId, 'subjects', subjId, 'topics');
      const snap = await getDocs(topicsRef);
      await addDoc(topicsRef, { title: newTopicTitle.trim(), order: snap.size + 1 });
      setNewTopicTitle('');
      setShowAddTopic(null);
      await fetchSyllabusTree();
    } catch (err: any) {
      alert('Failed to add topic: ' + (err.message || 'Unknown error'));
    } finally {
      setAddingTopic(false);
    }
  };

  const totalStandards = boards.reduce((a, b) => a + b.standards.length, 0);
  const totalSubjects = boards.reduce((a, b) => a + b.standards.reduce((c, d) => c + d.subjects.length, 0), 0);
  const totalTopics = boards.reduce((a, b) => a + b.standards.reduce((c, d) => c + d.subjects.reduce((e, f) => e + f.topics.length, 0), 0), 0);

  const statCards = [
    { label: 'Boards', value: boards.length, icon: Layers, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Standards', value: totalStandards, icon: GraduationCap, color: 'text-secondary bg-accent-light/20' },
    { label: 'Subjects', value: totalSubjects, icon: BookOpen, color: 'text-amber-600 bg-amber-50' },
    { label: 'Topics', value: totalTopics, icon: FileText, color: 'text-rose-600 bg-rose-50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Syllabus Management</h1>
        <p className="text-slate-500 mt-1">View and manage CBSE and Kerala State syllabus hierarchy.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4">
            <div className={"w-10 h-10 rounded-lg flex items-center justify-center " + color}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{value}</p>
              <p className="text-xs text-slate-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-secondary" />
          <span className="ml-3 text-slate-500">Loading syllabus...</span>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 mt-0.5" />
          <div>
            <p className="font-semibold text-red-700">Failed to load syllabus</p>
            <p className="text-sm text-red-600 mt-1">{error}</p>
            <button onClick={fetchSyllabusTree} className="mt-2 text-sm text-red-700 underline">Retry</button>
          </div>
        </div>
      ) : boards.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-slate-700">No syllabus data found</h3>
          <p className="text-sm text-slate-500 mt-1">Run the seed script to populate boards, standards, subjects, and topics.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {boards.map(board => (
            <BoardCard
              key={board.id}
              board={board}
              expandedBoards={expandedBoards}
              expandedStandards={expandedStandards}
              expandedSubjects={expandedSubjects}
              toggle={toggle}
              setExpandedBoards={setExpandedBoards}
              setExpandedStandards={setExpandedStandards}
              setExpandedSubjects={setExpandedSubjects}
              showAddTopic={showAddTopic}
              setShowAddTopic={setShowAddTopic}
              newTopicTitle={newTopicTitle}
              setNewTopicTitle={setNewTopicTitle}
              addingTopic={addingTopic}
              handleAddTopic={handleAddTopic}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function BoardCard({ board, expandedBoards, expandedStandards, expandedSubjects, toggle, setExpandedBoards, setExpandedStandards, setExpandedSubjects, showAddTopic, setShowAddTopic, newTopicTitle, setNewTopicTitle, addingTopic, handleAddTopic }: any) {
  const isExpanded = expandedBoards.has(board.id);
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <button onClick={() => toggle(expandedBoards, setExpandedBoards, board.id)} className="w-full flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors">
        <div className="flex items-center gap-3">
          {isExpanded ? <ChevronDown className="w-5 h-5 text-secondary" /> : <ChevronRight className="w-5 h-5 text-slate-400" />}
          <Layers className="w-5 h-5 text-secondary" />
          <span className="text-lg font-semibold text-slate-900">{board.name}</span>
        </div>
        <span className="text-xs text-slate-400">{board.standards.length} standards</span>
      </button>
      {isExpanded && (
        <div className="border-t border-slate-100">
          {board.standards.map((std: any) => {
            const stdKey = board.id + '/' + std.id;
            const stdExpanded = expandedStandards.has(stdKey);
            return (
              <div key={std.id} className="border-b border-slate-50 last:border-b-0">
                <button onClick={() => toggle(expandedStandards, setExpandedStandards, stdKey)} className="w-full flex items-center justify-between pl-12 pr-6 py-3 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-2">
                    {stdExpanded ? <ChevronDown className="w-4 h-4 text-secondary" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                    <GraduationCap className="w-4 h-4 text-secondary" />
                    <span className="font-medium text-slate-800">{std.name}</span>
                  </div>
                  <span className="text-xs text-slate-400">{std.subjects.length} subjects</span>
                </button>
                {stdExpanded && (
                  <div>
                    {std.subjects.map((subj: any) => {
                      const subjKey = stdKey + '/' + subj.id;
                      const subjExpanded = expandedSubjects.has(subjKey);
                      return (
                        <div key={subj.id} className="border-t border-slate-50">
                          <button onClick={() => toggle(expandedSubjects, setExpandedSubjects, subjKey)} className="w-full flex items-center justify-between pl-20 pr-6 py-2.5 hover:bg-slate-50 transition-colors">
                            <div className="flex items-center gap-2">
                              {subjExpanded ? <ChevronDown className="w-4 h-4 text-amber-600" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                              <BookOpen className="w-4 h-4 text-amber-600" />
                              <span className="text-sm font-medium text-slate-700">{subj.name}</span>
                            </div>
                            <span className="text-xs text-slate-400">{subj.topics.length} topics</span>
                          </button>
                          {subjExpanded && (
                            <div className="pl-28 pr-6 pb-3">
                              {subj.topics.length === 0 ? (
                                <p className="text-xs text-slate-400 py-1">No topics yet</p>
                              ) : (
                                <ul className="space-y-1">
                                  {subj.topics.map((topic: any, idx: number) => (
                                    <li key={topic.id} className="flex items-center gap-2 text-sm text-slate-600 py-1">
                                      <FileText className="w-3.5 h-3.5 text-rose-400" />
                                      <span className="text-xs text-slate-400 w-5">{idx + 1}.</span>
                                      {topic.title}
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {showAddTopic === subjKey ? (
                                <div className="mt-2 flex items-center gap-2">
                                  <input type="text" value={newTopicTitle} onChange={(e: any) => setNewTopicTitle(e.target.value)} placeholder="Topic title" className="flex-1 text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-secondary" autoFocus onKeyDown={(e: any) => { if (e.key === 'Enter') handleAddTopic(board.id, std.id, subj.id); if (e.key === 'Escape') { setShowAddTopic(null); setNewTopicTitle(''); } }} />
                                  <button onClick={() => handleAddTopic(board.id, std.id, subj.id)} disabled={addingTopic || !newTopicTitle.trim()} className="px-3 py-1.5 bg-secondary text-white text-sm rounded-lg hover:bg-primary-dark disabled:opacity-50">{addingTopic ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add'}</button>
                                  <button onClick={() => { setShowAddTopic(null); setNewTopicTitle(''); }} className="px-2 py-1.5 text-sm text-slate-500 hover:text-slate-700">Cancel</button>
                                </div>
                              ) : (
                                <button onClick={() => setShowAddTopic(subjKey)} className="mt-2 flex items-center gap-1 text-xs text-secondary hover:text-primary-dark"><Plus className="w-3.5 h-3.5" /> Add topic</button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
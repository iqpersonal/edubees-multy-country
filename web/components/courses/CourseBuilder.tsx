'use client';

import { useState } from 'react';
import { Plus, Trash2, GripVertical, ChevronDown, ChevronUp, Video, FileText, HelpCircle, ClipboardList } from 'lucide-react';
import LessonEditor, { LessonData } from './LessonEditor';

export interface SectionData {
  id?: string;
  title: string;
  description: string;
  lessons: LessonData[];
}

interface Props {
  sections: SectionData[];
  onChange: (sections: SectionData[]) => void;
}

const LESSON_TYPES = [
  { type: 'video' as const, label: 'Video', icon: Video },
  { type: 'text' as const, label: 'Text', icon: FileText },
  { type: 'quiz' as const, label: 'Quiz', icon: HelpCircle },
  { type: 'assignment' as const, label: 'Assignment', icon: ClipboardList },
];

export default function CourseBuilder({ sections, onChange }: Props) {
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set([0]));
  const [addingLesson, setAddingLesson] = useState<number | null>(null);

  const toggleSection = (idx: number) => {
    const next = new Set(expandedSections);
    next.has(idx) ? next.delete(idx) : next.add(idx);
    setExpandedSections(next);
  };

  const addSection = () => {
    const updated = [...sections, { title: '', description: '', lessons: [] }];
    onChange(updated);
    setExpandedSections(new Set([...expandedSections, updated.length - 1]));
  };

  const updateSection = (idx: number, partial: Partial<SectionData>) => {
    const updated = [...sections];
    updated[idx] = { ...updated[idx], ...partial };
    onChange(updated);
  };

  const deleteSection = (idx: number) => {
    onChange(sections.filter((_, i) => i !== idx));
    const next = new Set<number>();
    expandedSections.forEach(i => { if (i < idx) next.add(i); else if (i > idx) next.add(i - 1); });
    setExpandedSections(next);
  };

  const addLesson = (sectionIdx: number, type: LessonData['type']) => {
    const updated = [...sections];
    updated[sectionIdx] = {
      ...updated[sectionIdx],
      lessons: [...updated[sectionIdx].lessons, { title: '', type, isFree: false, estimatedMinutes: 0, quizQuestions: type === 'quiz' ? [] : undefined, passingScore: type === 'quiz' ? 70 : undefined, maxScore: type === 'assignment' ? 100 : undefined }]
    };
    onChange(updated);
    setAddingLesson(null);
  };

  const updateLesson = (sectionIdx: number, lessonIdx: number, lesson: LessonData) => {
    const updated = [...sections];
    const lessons = [...updated[sectionIdx].lessons];
    lessons[lessonIdx] = lesson;
    updated[sectionIdx] = { ...updated[sectionIdx], lessons };
    onChange(updated);
  };

  const deleteLesson = (sectionIdx: number, lessonIdx: number) => {
    const updated = [...sections];
    updated[sectionIdx] = { ...updated[sectionIdx], lessons: updated[sectionIdx].lessons.filter((_, i) => i !== lessonIdx) };
    onChange(updated);
  };

  const totalLessons = sections.reduce((s, sec) => s + sec.lessons.length, 0);
  const totalMinutes = sections.reduce((s, sec) => s + sec.lessons.reduce((ls, l) => ls + l.estimatedMinutes, 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-800">Course Content</h3>
          <p className="text-sm text-slate-500">{sections.length} sections, {totalLessons} lessons, {totalMinutes} min total</p>
        </div>
        <button type="button" onClick={addSection} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition">
          <Plus className="w-4 h-4" /> Add Section
        </button>
      </div>

      {sections.length === 0 && (
        <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
          <p className="text-slate-500 mb-3">No sections yet. Start building your course!</p>
          <button type="button" onClick={addSection} className="text-primary font-medium hover:underline">+ Add first section</button>
        </div>
      )}

      {sections.map((section, si) => (
        <div key={si} className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 cursor-pointer" onClick={() => toggleSection(si)}>
            <GripVertical className="w-4 h-4 text-slate-300 cursor-grab" />
            <span className="text-sm font-bold text-slate-500">Section {si + 1}</span>
            <span className="flex-1 font-medium text-slate-800 truncate">{section.title || 'Untitled Section'}</span>
            <span className="text-xs text-slate-400">{section.lessons.length} lessons</span>
            <button type="button" onClick={(e) => { e.stopPropagation(); deleteSection(si); }} className="p-1 text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
            {expandedSections.has(si) ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </div>

          {expandedSections.has(si) && (
            <div className="p-4 space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-600">Section Title *</label>
                  <input type="text" value={section.title} onChange={e => updateSection(si, { title: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/10 text-sm" placeholder="e.g. Getting Started" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Description</label>
                  <input type="text" value={section.description} onChange={e => updateSection(si, { description: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" placeholder="Brief section description" />
                </div>
              </div>

              <div className="space-y-2">
                {section.lessons.map((lesson, li) => (
                  <LessonEditor key={li} lesson={lesson} index={li} onChange={(l) => updateLesson(si, li, l)} onDelete={() => deleteLesson(si, li)} />
                ))}
              </div>

              {addingLesson === si ? (
                <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg">
                  <span className="text-sm text-slate-600 mr-2">Add:</span>
                  {LESSON_TYPES.map(({ type, label, icon: LIcon }) => (
                    <button key={type} type="button" onClick={() => addLesson(si, type)} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm hover:border-primary hover:text-primary transition">
                      <LIcon className="w-3.5 h-3.5" /> {label}
                    </button>
                  ))}
                  <button type="button" onClick={() => setAddingLesson(null)} className="ml-auto text-xs text-slate-400 hover:text-slate-600">Cancel</button>
                </div>
              ) : (
                <button type="button" onClick={() => setAddingLesson(si)} className="text-sm text-primary font-medium hover:underline">+ Add Lesson</button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
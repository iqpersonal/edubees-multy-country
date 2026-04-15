'use client';

import { useState } from 'react';
import { Video, FileText, HelpCircle, ClipboardList, Trash2, GripVertical, ChevronDown, ChevronUp } from 'lucide-react';

export interface LessonData {
  id?: string;
  title: string;
  type: 'video' | 'text' | 'quiz' | 'assignment';
  content?: string;
  videoUrl?: string;
  videoDuration?: number;
  isFree: boolean;
  estimatedMinutes: number;
  quizQuestions?: QuizQuestionData[];
  passingScore?: number;
  assignmentPrompt?: string;
  maxScore?: number;
}

export interface QuizQuestionData {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

const LESSON_TYPE_ICONS = { video: Video, text: FileText, quiz: HelpCircle, assignment: ClipboardList };
const LESSON_TYPE_LABELS = { video: 'Video', text: 'Text', quiz: 'Quiz', assignment: 'Assignment' };

interface Props {
  lesson: LessonData;
  index: number;
  onChange: (lesson: LessonData) => void;
  onDelete: () => void;
}

export default function LessonEditor({ lesson, index, onChange, onDelete }: Props) {
  const [expanded, setExpanded] = useState(!lesson.id);
  const Icon = LESSON_TYPE_ICONS[lesson.type];

  const update = (partial: Partial<LessonData>) => onChange({ ...lesson, ...partial });

  const addQuestion = () => {
    const questions = lesson.quizQuestions || [];
    update({
      quizQuestions: [...questions, { id: crypto.randomUUID(), question: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' }]
    });
  };

  const updateQuestion = (qi: number, partial: Partial<QuizQuestionData>) => {
    const questions = [...(lesson.quizQuestions || [])];
    questions[qi] = { ...questions[qi], ...partial };
    update({ quizQuestions: questions });
  };

  const removeQuestion = (qi: number) => {
    update({ quizQuestions: (lesson.quizQuestions || []).filter((_, i) => i !== qi) });
  };

  return (
    <div className="border border-slate-200 rounded-xl bg-white">
      <div className="flex items-center gap-3 px-4 py-3 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <GripVertical className="w-4 h-4 text-slate-300 cursor-grab" />
        <Icon className="w-4 h-4 text-slate-500" />
        <span className="text-xs font-medium text-slate-400 uppercase">{LESSON_TYPE_LABELS[lesson.type]}</span>
        <span className="flex-1 font-medium text-slate-800 truncate">{lesson.title || `Lesson ${index + 1}`}</span>
        {lesson.isFree && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">Free</span>}
        <button type="button" onClick={(e) => { e.stopPropagation(); onDelete(); }} className="p-1 text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
        {expanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
      </div>

      {expanded && (
        <div className="px-4 pb-4 space-y-4 border-t border-slate-100 pt-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-600">Title *</label>
              <input type="text" value={lesson.title} onChange={e => update({ title: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/10 text-sm" placeholder="Lesson title" />
            </div>
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-sm font-medium text-slate-600">Duration (min)</label>
                <input type="number" min={0} value={lesson.estimatedMinutes} onChange={e => update({ estimatedMinutes: parseInt(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={lesson.isFree} onChange={e => update({ isFree: e.target.checked })} className="rounded border-slate-300" />
                  <span className="text-sm text-slate-600">Free preview</span>
                </label>
              </div>
            </div>
          </div>

          {lesson.type === 'video' && (
            <div>
              <label className="text-sm font-medium text-slate-600">Video URL</label>
              <input type="url" value={lesson.videoUrl || ''} onChange={e => update({ videoUrl: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" placeholder="https://..." />
            </div>
          )}

          {lesson.type === 'text' && (
            <div>
              <label className="text-sm font-medium text-slate-600">Content</label>
              <textarea rows={6} value={lesson.content || ''} onChange={e => update({ content: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" placeholder="Lesson content (supports markdown)" />
            </div>
          )}

          {lesson.type === 'quiz' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-slate-600">Questions</label>
                <div className="flex items-center gap-3">
                  <label className="text-xs text-slate-500">Pass score:</label>
                  <input type="number" min={0} max={100} value={lesson.passingScore || 70} onChange={e => update({ passingScore: parseInt(e.target.value) || 70 })} className="w-16 px-2 py-1 rounded border border-slate-200 text-xs" />
                  <span className="text-xs text-slate-400">%</span>
                </div>
              </div>
              {(lesson.quizQuestions || []).map((q, qi) => (
                <div key={q.id} className="p-3 bg-slate-50 rounded-lg space-y-2">
                  <div className="flex gap-2">
                    <input type="text" value={q.question} onChange={e => updateQuestion(qi, { question: e.target.value })} className="flex-1 px-3 py-2 rounded border border-slate-200 text-sm" placeholder={`Question ${qi + 1}`} />
                    <button type="button" onClick={() => removeQuestion(qi)} className="p-2 text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                  {q.options.map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2 ml-4">
                      <input type="radio" name={`q-${q.id}`} checked={q.correctIndex === oi} onChange={() => updateQuestion(qi, { correctIndex: oi })} className="text-primary" />
                      <input type="text" value={opt} onChange={e => { const opts = [...q.options]; opts[oi] = e.target.value; updateQuestion(qi, { options: opts }); }} className="flex-1 px-2 py-1 rounded border border-slate-200 text-sm" placeholder={`Option ${oi + 1}`} />
                    </div>
                  ))}
                  <input type="text" value={q.explanation || ''} onChange={e => updateQuestion(qi, { explanation: e.target.value })} className="ml-4 w-[calc(100%-1rem)] px-2 py-1 rounded border border-slate-200 text-xs text-slate-500" placeholder="Explanation (optional)" />
                </div>
              ))}
              <button type="button" onClick={addQuestion} className="text-sm text-primary font-medium hover:underline">+ Add Question</button>
            </div>
          )}

          {lesson.type === 'assignment' && (
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-slate-600">Assignment Prompt</label>
                <textarea rows={4} value={lesson.assignmentPrompt || ''} onChange={e => update({ assignmentPrompt: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" placeholder="Describe the assignment..." />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600">Max Score</label>
                <input type="number" min={1} value={lesson.maxScore || 100} onChange={e => update({ maxScore: parseInt(e.target.value) || 100 })} className="mt-1 w-24 px-3 py-2 rounded-lg border border-slate-200 text-sm" />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
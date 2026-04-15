'use client';

import { useEffect, useState } from 'react';
import { doc, getDoc, getDocs, collection, query, orderBy, setDoc } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { BookOpen, Award, CheckCircle, Clock, Video, FileText, HelpCircle, ClipboardList, User, Play, Lock, ChevronDown, ChevronUp, BarChart3 } from 'lucide-react';

interface Lesson { id: string; title: string; type: string; order: number; isFree: boolean; estimatedMinutes: number; videoUrl?: string; content?: string; quizQuestions?: any[]; assignmentPrompt?: string; }
interface Section { id: string; title: string; description?: string; order: number; lessonCount: number; totalDuration: number; lessons: Lesson[]; }
interface Course { id: string; title: string; description: string; subject: string; level: string; price: number; currency: string; creatorId: string; creatorName: string; status: string; sectionCount: number; lessonCount: number; totalDuration: number; enrolledCount: number; rating: number; tags: string[]; requirements: string[]; whatYouLearn: string[]; }
interface Enrollment { completedLessons: string[]; currentLessonId?: string; progress: number; }

const LESSON_ICONS: Record<string, any> = { video: Video, text: FileText, quiz: HelpCircle, assignment: ClipboardList };

export default function CourseDetails({ courseId }: { courseId: string }) {
  const [course, setCourse] = useState<Course | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  useEffect(() => { const unsub = onAuthStateChanged(auth, (u) => setUser(u)); return () => unsub(); }, []);

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const courseDoc = await getDoc(doc(db, 'courses', courseId));
        if (!courseDoc.exists()) {
          const classDoc = await getDoc(doc(db, 'classes', courseId));
          if (classDoc.exists()) { setCourse({ id: classDoc.id, ...classDoc.data() } as any); setLoading(false); return; }
          setLoading(false); return;
        }
        const courseData = { id: courseDoc.id, ...courseDoc.data() } as Course;
        setCourse(courseData);

        const secSnap = await getDocs(query(collection(db, 'courses', courseId, 'sections'), orderBy('order')));
        const secs: Section[] = [];
        for (const secDoc of secSnap.docs) {
          const lessonSnap = await getDocs(query(collection(db, 'courses', courseId, 'sections', secDoc.id, 'lessons'), orderBy('order')));
          secs.push({ id: secDoc.id, ...secDoc.data(), lessons: lessonSnap.docs.map(l => ({ id: l.id, ...l.data() } as Lesson)) } as Section);
        }
        setSections(secs);
        if (secs.length > 0) setExpandedSections(new Set([secs[0].id]));
      } catch (err) { console.error(err); }
      setLoading(false);
    };
    fetchCourse();
  }, [courseId]);

  useEffect(() => {
    if (!user || !courseId) return;
    getDoc(doc(db, 'courses', courseId, 'enrollments', user.uid)).then(d => { if (d.exists()) setEnrollment(d.data() as Enrollment); }).catch(() => {});
  }, [user, courseId]);

  const handleEnroll = async () => {
    if (!user) { return; }
    setEnrolling(true);
    try {
      await setDoc(doc(db, 'courses', courseId, 'enrollments', user.uid), { userId: user.uid, courseId, completedLessons: [], progress: 0, enrolledAt: new Date().toISOString(), lastAccessedAt: new Date().toISOString() });
      setEnrollment({ completedLessons: [], progress: 0 });
    } catch (err) { console.error(err); }
    setEnrolling(false);
  };

  const selectLesson = (lesson: Lesson) => {
    if (lesson.isFree || enrollment) setActiveLesson(lesson);
  };

  const toggleSection = (id: string) => {
    const next = new Set(expandedSections);
    next.has(id) ? next.delete(id) : next.add(id);
    setExpandedSections(next);
  };

  const durationDisplay = (mins: number) => mins < 60 ? mins + ' min' : Math.floor(mins / 60) + 'h ' + (mins % 60 > 0 ? (mins % 60) + 'm' : '');

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
  if (!course) return <div className="text-center py-20"><h3 className="text-xl text-slate-900">Course not found</h3></div>;
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {activeLesson ? (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <button onClick={() => setActiveLesson(null)} className="text-sm text-primary hover:underline">&larr; Back to course</button>
            {activeLesson.type === 'video' && activeLesson.videoUrl && (
              <div className="aspect-video bg-black rounded-xl overflow-hidden">
                <video src={activeLesson.videoUrl} controls className="w-full h-full" autoPlay />
              </div>
            )}
            <div>
              <h2 className="text-2xl font-bold text-slate-900">{activeLesson.title}</h2>
              <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
                <span className="capitalize">{activeLesson.type}</span>
                {activeLesson.estimatedMinutes > 0 && <span>{activeLesson.estimatedMinutes} min</span>}
              </div>
            </div>
            {activeLesson.type === 'text' && activeLesson.content && (
              <div className="prose prose-slate max-w-none bg-white p-6 rounded-xl border border-slate-100"><pre className="whitespace-pre-wrap font-sans">{activeLesson.content}</pre></div>
            )}
            {activeLesson.type === 'assignment' && activeLesson.assignmentPrompt && (
              <div className="bg-white p-6 rounded-xl border border-slate-100 space-y-4">
                <h3 className="font-bold text-slate-800">Assignment</h3>
                <p className="text-slate-600">{activeLesson.assignmentPrompt}</p>
                {enrollment && <textarea rows={6} className="w-full px-4 py-3 rounded-xl border border-slate-200" placeholder="Write your answer..." />}
              </div>
            )}
          </div>
          <div className="space-y-2 bg-white rounded-xl p-4 border border-slate-100 h-fit max-h-[80vh] overflow-y-auto">
            <h3 className="font-bold text-slate-800 mb-3">Course Content</h3>
            {sections.map(sec => (
              <div key={sec.id}>
                <button onClick={() => toggleSection(sec.id)} className="w-full flex items-center justify-between py-2 text-sm font-medium text-slate-700">{sec.title} {expandedSections.has(sec.id) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}</button>
                {expandedSections.has(sec.id) && sec.lessons.map(lesson => {
                  const LIcon = LESSON_ICONS[lesson.type] || FileText;
                  const isCompleted = enrollment?.completedLessons?.includes(lesson.id);
                  const isActive = activeLesson?.id === lesson.id;
                  return (
                    <button key={lesson.id} onClick={() => selectLesson(lesson)} className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-left transition ${isActive ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 text-slate-600'}`}>
                      {isCompleted ? <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" /> : <LIcon className="w-4 h-4 flex-shrink-0" />}
                      <span className="flex-1 truncate">{lesson.title}</span>
                      {!lesson.isFree && !enrollment && <Lock className="w-3 h-3 text-slate-400" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                {course.subject && <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold">{course.subject}</span>}
                {course.level && <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs">{course.level}</span>}
              </div>
              <h1 className="text-3xl font-bold text-slate-900 mb-3">{course.title}</h1>
              <div className="flex items-center gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-1"><User className="w-4 h-4" /> {course.creatorName}</span>
                <span className="flex items-center gap-1"><BookOpen className="w-4 h-4" /> {course.lessonCount} lessons</span>
                <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {durationDisplay(course.totalDuration)}</span>
                <span className="flex items-center gap-1"><BarChart3 className="w-4 h-4" /> {course.enrolledCount} enrolled</span>
              </div>
            </div>

            {course.description && (
              <div><h2 className="text-xl font-bold text-slate-800 mb-3">About this Course</h2><p className="text-slate-600 leading-relaxed">{course.description}</p></div>
            )}

            {course.whatYouLearn?.length > 0 && (
              <div className="bg-white p-6 rounded-xl border border-slate-100">
                <h2 className="text-xl font-bold text-slate-800 mb-4">What You Will Learn</h2>
                <div className="grid md:grid-cols-2 gap-3">{course.whatYouLearn.map((item, i) => (<div key={i} className="flex items-start gap-2"><CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" /><span className="text-slate-600">{item}</span></div>))}</div>
              </div>
            )}

            <div>
              <h2 className="text-xl font-bold text-slate-800 mb-4">Course Content</h2>
              <p className="text-sm text-slate-500 mb-4">{sections.length} sections &bull; {course.lessonCount} lessons &bull; {durationDisplay(course.totalDuration)}</p>
              <div className="space-y-2">
                {sections.map(sec => (
                  <div key={sec.id} className="border border-slate-200 rounded-xl overflow-hidden">
                    <button onClick={() => toggleSection(sec.id)} className="w-full flex items-center justify-between px-5 py-4 bg-slate-50 hover:bg-slate-100 transition">
                      <div className="flex items-center gap-3"><span className="font-medium text-slate-800">{sec.title}</span></div>
                      <div className="flex items-center gap-3"><span className="text-xs text-slate-500">{sec.lessonCount} lessons &bull; {durationDisplay(sec.totalDuration)}</span>{expandedSections.has(sec.id) ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}</div>
                    </button>
                    {expandedSections.has(sec.id) && (
                      <div className="divide-y divide-slate-100">
                        {sec.lessons.map(lesson => {
                          const LIcon = LESSON_ICONS[lesson.type] || FileText;
                          const canAccess = lesson.isFree || !!enrollment;
                          return (
                            <button key={lesson.id} onClick={() => canAccess && selectLesson(lesson)} className={`w-full flex items-center gap-3 px-5 py-3 text-left transition ${canAccess ? 'hover:bg-slate-50 cursor-pointer' : 'cursor-default'}`}>
                              <LIcon className="w-4 h-4 text-slate-400 flex-shrink-0" />
                              <span className="flex-1 text-sm text-slate-700">{lesson.title}</span>
                              {lesson.isFree && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Free</span>}
                              {lesson.estimatedMinutes > 0 && <span className="text-xs text-slate-400">{lesson.estimatedMinutes}m</span>}
                              {!canAccess && <Lock className="w-3.5 h-3.5 text-slate-300" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {course.requirements?.length > 0 && (
              <div><h2 className="text-xl font-bold text-slate-800 mb-3">Requirements</h2><ul className="list-disc list-inside space-y-1 text-slate-600">{course.requirements.map((r, i) => <li key={i}>{r}</li>)}</ul></div>
            )}
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-100 p-6 sticky top-24">
              <div className="text-3xl font-bold text-slate-900 mb-1">{course.price > 0 ? `${course.price} ${course.currency}` : 'Free'}</div>
              {enrollment ? (
                <div className="space-y-4 mt-4">
                  <div className="flex items-center justify-between text-sm"><span className="text-slate-600">Progress</span><span className="font-bold text-primary">{enrollment.progress}%</span></div>
                  <div className="w-full bg-slate-100 rounded-full h-2"><div className="bg-primary h-2 rounded-full transition-all" style={{ width: enrollment.progress + '%' }} /></div>
                  <button onClick={() => { const first = sections[0]?.lessons[0]; if (first) selectLesson(first); }} className="w-full py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition flex items-center justify-center gap-2"><Play className="w-5 h-5" /> Continue Learning</button>
                </div>
              ) : (
                <button onClick={handleEnroll} disabled={enrolling} className="w-full py-3 mt-4 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition disabled:opacity-50">{enrolling ? 'Enrolling...' : 'Enroll Now'}</button>
              )}
              <div className="mt-6 space-y-3 text-sm text-slate-600">
                {[`${course.lessonCount} lessons`, durationDisplay(course.totalDuration) + ' total', 'Certificate on completion', 'Full lifetime access'].map((feat, i) => (
                  <div key={i} className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-500" />{feat}</div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {activeLesson ? (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <button onClick={() => setActiveLesson(null)} className="text-sm text-primary hover:underline">&larr; Back to course</button>
            {activeLesson.type === 'video' && activeLesson.videoUrl && (
              <div className="aspect-video bg-black rounded-xl overflow-hidden">
                <video src={activeLesson.videoUrl} controls className="w-full h-full" autoPlay />
              </div>
            )}
            <div>
              <h2 className="text-2xl font-bold text-slate-900">{activeLesson.title}</h2>
              <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
                <span className="capitalize">{activeLesson.type}</span>
                {activeLesson.estimatedMinutes > 0 && <span>{activeLesson.estimatedMinutes} min</span>}
              </div>
            </div>
            {activeLesson.type === 'text' && activeLesson.content && (
              <div className="prose prose-slate max-w-none bg-white p-6 rounded-xl border border-slate-100"><pre className="whitespace-pre-wrap font-sans">{activeLesson.content}</pre></div>
            )}
            {activeLesson.type === 'assignment' && activeLesson.assignmentPrompt && (
              <div className="bg-white p-6 rounded-xl border border-slate-100 space-y-4">
                <h3 className="font-bold text-slate-800">Assignment</h3>
                <p className="text-slate-600">{activeLesson.assignmentPrompt}</p>
                {enrollment && <textarea rows={6} className="w-full px-4 py-3 rounded-xl border border-slate-200" placeholder="Write your answer..." />}
              </div>
            )}
          </div>
          <div className="space-y-2 bg-white rounded-xl p-4 border border-slate-100 h-fit max-h-[80vh] overflow-y-auto">
            <h3 className="font-bold text-slate-800 mb-3">Course Content</h3>
            {sections.map(sec => (
              <div key={sec.id}>
                <button onClick={() => toggleSection(sec.id)} className="w-full flex items-center justify-between py-2 text-sm font-medium text-slate-700">{sec.title} {expandedSections.has(sec.id) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}</button>
                {expandedSections.has(sec.id) && sec.lessons.map(lesson => {
                  const LIcon = LESSON_ICONS[lesson.type] || FileText;
                  const isCompleted = enrollment?.completedLessons?.includes(lesson.id);
                  const isActive = activeLesson?.id === lesson.id;
                  return (
                    <button key={lesson.id} onClick={() => selectLesson(lesson)} className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-left transition ${isActive ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 text-slate-600'}`}>
                      {isCompleted ? <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" /> : <LIcon className="w-4 h-4 flex-shrink-0" />}
                      <span className="flex-1 truncate">{lesson.title}</span>
                      {!lesson.isFree && !enrollment && <Lock className="w-3 h-3 text-slate-400" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                {course.subject && <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold">{course.subject}</span>}
                {course.level && <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs">{course.level}</span>}
              </div>
              <h1 className="text-3xl font-bold text-slate-900 mb-3">{course.title}</h1>
              <div className="flex items-center gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-1"><User className="w-4 h-4" /> {course.creatorName}</span>
                <span className="flex items-center gap-1"><BookOpen className="w-4 h-4" /> {course.lessonCount} lessons</span>
                <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {durationDisplay(course.totalDuration)}</span>
                <span className="flex items-center gap-1"><BarChart3 className="w-4 h-4" /> {course.enrolledCount} enrolled</span>
              </div>
            </div>

            {course.description && (
              <div><h2 className="text-xl font-bold text-slate-800 mb-3">About this Course</h2><p className="text-slate-600 leading-relaxed">{course.description}</p></div>
            )}

            {course.whatYouLearn?.length > 0 && (
              <div className="bg-white p-6 rounded-xl border border-slate-100">
                <h2 className="text-xl font-bold text-slate-800 mb-4">What You Will Learn</h2>
                <div className="grid md:grid-cols-2 gap-3">{course.whatYouLearn.map((item, i) => (<div key={i} className="flex items-start gap-2"><CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" /><span className="text-slate-600">{item}</span></div>))}</div>
              </div>
            )}

            <div>
              <h2 className="text-xl font-bold text-slate-800 mb-4">Course Content</h2>
              <p className="text-sm text-slate-500 mb-4">{sections.length} sections &bull; {course.lessonCount} lessons &bull; {durationDisplay(course.totalDuration)}</p>
              <div className="space-y-2">
                {sections.map(sec => (
                  <div key={sec.id} className="border border-slate-200 rounded-xl overflow-hidden">
                    <button onClick={() => toggleSection(sec.id)} className="w-full flex items-center justify-between px-5 py-4 bg-slate-50 hover:bg-slate-100 transition">
                      <div className="flex items-center gap-3"><span className="font-medium text-slate-800">{sec.title}</span></div>
                      <div className="flex items-center gap-3"><span className="text-xs text-slate-500">{sec.lessonCount} lessons &bull; {durationDisplay(sec.totalDuration)}</span>{expandedSections.has(sec.id) ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}</div>
                    </button>
                    {expandedSections.has(sec.id) && (
                      <div className="divide-y divide-slate-100">
                        {sec.lessons.map(lesson => {
                          const LIcon = LESSON_ICONS[lesson.type] || FileText;
                          const canAccess = lesson.isFree || !!enrollment;
                          return (
                            <button key={lesson.id} onClick={() => canAccess && selectLesson(lesson)} className={`w-full flex items-center gap-3 px-5 py-3 text-left transition ${canAccess ? 'hover:bg-slate-50 cursor-pointer' : 'cursor-default'}`}>
                              <LIcon className="w-4 h-4 text-slate-400 flex-shrink-0" />
                              <span className="flex-1 text-sm text-slate-700">{lesson.title}</span>
                              {lesson.isFree && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Free</span>}
                              {lesson.estimatedMinutes > 0 && <span className="text-xs text-slate-400">{lesson.estimatedMinutes}m</span>}
                              {!canAccess && <Lock className="w-3.5 h-3.5 text-slate-300" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {course.requirements?.length > 0 && (
              <div><h2 className="text-xl font-bold text-slate-800 mb-3">Requirements</h2><ul className="list-disc list-inside space-y-1 text-slate-600">{course.requirements.map((r, i) => <li key={i}>{r}</li>)}</ul></div>
            )}
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-100 p-6 sticky top-24">
              <div className="text-3xl font-bold text-slate-900 mb-1">{course.price > 0 ? `${course.price} ${course.currency}` : 'Free'}</div>
              {enrollment ? (
                <div className="space-y-4 mt-4">
                  <div className="flex items-center justify-between text-sm"><span className="text-slate-600">Progress</span><span className="font-bold text-primary">{enrollment.progress}%</span></div>
                  <div className="w-full bg-slate-100 rounded-full h-2"><div className="bg-primary h-2 rounded-full transition-all" style={{ width: enrollment.progress + '%' }} /></div>
                  <button onClick={() => { const first = sections[0]?.lessons[0]; if (first) selectLesson(first); }} className="w-full py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition flex items-center justify-center gap-2"><Play className="w-5 h-5" /> Continue Learning</button>
                </div>
              ) : (
                <button onClick={handleEnroll} disabled={enrolling} className="w-full py-3 mt-4 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition disabled:opacity-50">{enrolling ? 'Enrolling...' : 'Enroll Now'}</button>
              )}
              <div className="mt-6 space-y-3 text-sm text-slate-600">
                {[`${course.lessonCount} lessons`, durationDisplay(course.totalDuration) + ' total', 'Certificate on completion', 'Full lifetime access'].map((feat, i) => (
                  <div key={i} className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-500" />{feat}</div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
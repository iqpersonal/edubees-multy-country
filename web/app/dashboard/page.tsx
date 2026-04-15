'use client';

import { useEffect, useState } from 'react';
import { db, auth } from '@/lib/firebase';
import { collection, query, where, getDocs, orderBy, doc, updateDoc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen, Calendar, Clock, Video, ArrowRight, LogOut, XCircle, Sparkles,
  BrainCircuit, Users, DollarSign, Star, CheckCircle, AlertTriangle,
  PlusCircle, Eye, Edit3, BarChart3, MessageSquare, User, Share2, ExternalLink
} from 'lucide-react';

interface Booking {
  id: string;
  tutorId?: string;
  studentId?: string;
  tutorName?: string;
  studentName?: string;
  slot: string;
  startTime?: string;
  subject?: string;
  status: string;
  price: number;
  currency: string;
}

interface Course {
  id: string;
  title: string;
  subject: string;
  price: number;
  level: string;
  description: string;
  teacherId: string;
  createdAt: string;
}

interface Review {
  id: string;
  studentName: string;
  rating: number;
  comment: string;
  createdAt: string;
  subject?: string;
}

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Student state
  const [bookings, setBookings] = useState<Booking[]>([]);

  // Teacher state
  const [teacherBookings, setTeacherBookings] = useState<Booking[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState({ students: 0, earnings: 0, rating: 0, reviewCount: 0, courseCount: 0 });
  const [profileCompletion, setProfileCompletion] = useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push('/login');
        return;
      }
      setUser(currentUser);

      try {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setUserData(data);

          if (data.role === 'teacher' || data.role === 'tutor') {
            await loadTeacherData(currentUser.uid, data);
          } else {
            await loadStudentData(currentUser.uid);
          }
        }
      } catch (error) {
        console.error('Error fetching user profile:', error);
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [router]);

  const loadStudentData = async (uid: string) => {
    try {
      const q = query(collection(db, 'bookings'), where('studentId', '==', uid));
      const snapshot = await getDocs(q);
      setBookings(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Booking)));
    } catch (err) {
      console.error('Error fetching bookings:', err);
    }
  };

  const loadTeacherData = async (uid: string, profile: any) => {
    try {
      // Bookings for this teacher
      const bq = query(collection(db, 'bookings'), where('tutorId', '==', uid));
      const bSnap = await getDocs(bq);
      const allBookings = bSnap.docs.map(d => ({ id: d.id, ...d.data() } as Booking));
      setTeacherBookings(allBookings);

      // Courses by this teacher
      const cq = query(collection(db, 'classes'), where('teacherId', '==', uid));
      const cSnap = await getDocs(cq);
      setCourses(cSnap.docs.map(d => ({ id: d.id, ...d.data() } as Course)));

      // Reviews for this teacher
      const rq = query(collection(db, 'reviews'), where('teacherId', '==', uid));
      const rSnap = await getDocs(rq);
      const revs = rSnap.docs.map(d => ({ id: d.id, ...d.data() } as Review));
      setReviews(revs);

      // Calculate stats
      const uniqueStudents = new Set(allBookings.map(b => b.studentId)).size;
      const completedBookings = allBookings.filter(b => b.status === 'completed');
      const totalEarnings = completedBookings.reduce((sum, b) => sum + (b.price || 0), 0);
      const avgRating = revs.length > 0 ? revs.reduce((sum, r) => sum + r.rating, 0) / revs.length : 0;

      setStats({
        students: uniqueStudents,
        earnings: totalEarnings,
        rating: Math.round(avgRating * 10) / 10,
        reviewCount: revs.length,
        courseCount: cSnap.size,
      });

      // Profile completion
      let complete = 0;
      const fields = ['name', 'bio', 'subjects', 'hourlyRate', 'qualifications'];
      fields.forEach(f => { if (profile[f] && (Array.isArray(profile[f]) ? profile[f].length > 0 : true)) complete++; });
      setProfileCompletion(Math.round((complete / fields.length) * 100));
    } catch (err) {
      console.error('Error loading teacher data:', err);
    }
  };

  const handleCancel = async (bookingId: string) => {
    if (!confirm('Are you sure you want to cancel this booking?')) return;
    try {
      // Get booking to find the slot to free
      const bookingSnap = await getDoc(doc(db, 'bookings', bookingId));
      const bookingData = bookingSnap.data();

      await updateDoc(doc(db, 'bookings', bookingId), { status: 'cancelled', cancelledAt: new Date().toISOString() });

      // Free the availability slot if we have the info
      if (bookingData?.tutorId && bookingData?.slotId) {
        try {
          await updateDoc(doc(db, 'users', bookingData.tutorId, 'availability', bookingData.slotId), {
            isBooked: false,
            bookedBy: null,
            bookingId: null
          });
        } catch (slotErr) {
        }
      }

      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: 'cancelled' } : b));
      setTeacherBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: 'cancelled' } : b));
    } catch (err) {
      console.error('Error cancelling booking:', err);
    }
  };

  const handleBookingAction = async (bookingId: string, action: 'confirmed' | 'completed' | 'cancelled') => {
    const labels: Record<string, string> = { confirmed: 'accept', completed: 'mark as completed', cancelled: 'decline' };
    if (!confirm(`Are you sure you want to ${labels[action]} this booking?`)) return;
    try {
      await updateDoc(doc(db, 'bookings', bookingId), { status: action, updatedAt: new Date().toISOString() });
      setTeacherBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: action } : b));
    } catch (err) {
      console.error('Error updating booking:', err);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const isTeacher = userData?.role === 'teacher' || userData?.role === 'tutor';

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="w-full py-4 px-6 flex justify-between items-center bg-white sticky top-0 z-50 border-b border-slate-100">
        <Link href="/" className="text-2xl font-bold text-primary-dark flex items-center gap-2">
          <img src="/logo.png" alt="EduBees" className="w-8 h-8" />
          <span>{isTeacher ? 'EduBeesTutor' : 'EduBeesLearner'}</span>
        </Link>
        <div className="flex items-center gap-4">
          {((userData?.role === 'school-admin' || userData?.role === 'admin' || userData?.role === 'super-admin') || userData?.role === 'admin' || userData?.role === 'super-admin') && (
            <Link href="/admin" className="hidden md:block text-slate-400 font-medium hover:text-slate-900 transition text-sm">
              Admin Panel
            </Link>
          )}
          <div className="flex items-center gap-3 pl-4 border-l border-slate-100">
            <div className="text-right hidden md:block">
              <div className="text-sm font-bold text-slate-900">{user?.displayName || userData?.name || 'User'}</div>
              <div className="text-xs text-slate-500 capitalize">{isTeacher ? 'EduBees Tutor' : 'EduBees Learner'}</div>
            </div>
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold">
              {(user?.displayName || userData?.name || 'U').charAt(0).toUpperCase()}
            </div>
            <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition ml-2" title="Sign Out">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8 md:px-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">
          {isTeacher ? `Welcome back, ${userData?.name?.split(' ')[0] || 'Teacher'}` : 'My Dashboard'}
        </h1>
        {isTeacher && <p className="text-slate-500 mb-8">Manage your courses, students, and schedule.</p>}
        {!isTeacher && <div className="mb-8" />}

        {isTeacher ? <TeacherDashboard
          bookings={teacherBookings}
          courses={courses}
          reviews={reviews}
          stats={stats}
          profileCompletion={profileCompletion}
          onBookingAction={handleBookingAction}
          userData={userData}
        /> : <StudentDashboard
          bookings={bookings}
          userData={userData}
          onCancel={handleCancel}
        />}
      </div>
    </main>
  );
}

/* ───────────── TEACHER DASHBOARD ───────────── */
function TeacherDashboard({ bookings, courses, reviews, stats, profileCompletion, onBookingAction, userData }: {
  bookings: Booking[];
  courses: Course[];
  reviews: Review[];
  stats: { students: number; earnings: number; rating: number; reviewCount: number; courseCount: number };
  profileCompletion: number;
  onBookingAction: (id: string, action: 'confirmed' | 'completed' | 'cancelled') => void;
  userData: any;
}) {
  const pending = bookings.filter(b => b.status === 'pending' || b.status === 'pending_payment');
  const confirmed = bookings.filter(b => b.status === 'confirmed');
  const completed = bookings.filter(b => b.status === 'completed');

  return (
    <div className="space-y-8">
      {/* Profile Completion Banner */}
      {profileCompletion < 100 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-500 flex-shrink-0" />
            <div>
              <h3 className="font-bold text-amber-900">Complete your profile ({profileCompletion}%)</h3>
              <p className="text-amber-700 text-sm">Teachers with complete profiles get more students. Add your bio, subjects, rate, and qualifications.</p>
            </div>
          </div>
          <Link href="/tutor-profile" className="px-5 py-2 bg-amber-500 text-white font-bold rounded-xl hover:bg-amber-600 transition text-sm whitespace-nowrap">
            Complete Profile
          </Link>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={<Users className="w-5 h-5" />} label="Students" value={stats.students.toString()} color="blue" />
        <StatCard icon={<DollarSign className="w-5 h-5" />} label="Earnings" value={`\u20B9${stats.earnings}`} color="green" />
        <StatCard icon={<Star className="w-5 h-5" />} label="Rating" value={stats.rating > 0 ? `${stats.rating}/5` : '--'} color="yellow" sub={stats.reviewCount > 0 ? `${stats.reviewCount} reviews` : ''} />
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="Courses" value={stats.courseCount.toString()} color="purple" />
        <StatCard icon={<Calendar className="w-5 h-5" />} label="Sessions" value={completed.length.toString()} color="teal" sub="completed" />
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left: Bookings + Courses */}
        <div className="lg:col-span-2 space-y-8">
          {/* Pending Bookings */}
          {pending.length > 0 && (
            <DashboardCard title="Pending Requests" icon={<Clock className="w-5 h-5 text-amber-500" />} badge={`${pending.length} new`} badgeColor="amber">
              <div className="space-y-3">
                {pending.map(b => (
                  <div key={b.id} className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 rounded-xl border border-slate-100 bg-white hover:shadow-md transition gap-3">
                    <div>
                      <h4 className="font-bold text-slate-900">{b.subject || 'Session'}</h4>
                      <p className="text-sm text-slate-500">{b.studentName || 'Student'} &middot; {formatSlot(b)}</p>
                      <p className="text-sm font-medium text-primary">{"₹"}{b.price || 0}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => onBookingAction(b.id, 'confirmed')} className="px-4 py-2 bg-green-500 text-white text-sm font-bold rounded-lg hover:bg-green-600 transition">Accept</button>
                      <button onClick={() => onBookingAction(b.id, 'cancelled')} className="px-4 py-2 bg-red-50 text-red-600 text-sm font-bold rounded-lg hover:bg-red-100 transition">Decline</button>
                    </div>
                  </div>
                ))}
              </div>
            </DashboardCard>
          )}

          {/* Upcoming Sessions */}
          <DashboardCard title="Upcoming Sessions" icon={<Calendar className="w-5 h-5 text-primary" />} badge={`${confirmed.length} scheduled`}>
            {confirmed.length === 0 ? (
              <EmptyState icon={<Calendar className="w-8 h-8" />} title="No upcoming sessions" subtitle="Waiting for students to book." />
            ) : (
              <div className="space-y-3">
                {confirmed.map(b => (
                  <div key={b.id} className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 rounded-xl border border-slate-100 bg-white hover:shadow-md transition gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                        <Video className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900">{b.subject || 'Session'}</h4>
                        <p className="text-sm text-slate-500">{b.studentName || 'Student'} &middot; {formatSlot(b)}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => onBookingAction(b.id, 'completed')} className="px-4 py-2 bg-slate-100 text-slate-700 text-sm font-bold rounded-lg hover:bg-green-50 hover:text-green-700 transition">Mark Completed</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardCard>

          {/* My Courses */}
          <DashboardCard title="My Courses" icon={<BookOpen className="w-5 h-5 text-purple-500" />} action={<Link href="/dashboard/courses/create" className="flex items-center gap-1 text-sm font-bold text-primary hover:underline"><PlusCircle className="w-4 h-4" /> New Course</Link>}>
            {courses.length === 0 ? (
              <EmptyState icon={<BookOpen className="w-8 h-8" />} title="No courses yet" subtitle="Create your first course to start teaching." />
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {courses.map(c => (
                  <div key={c.id} className="p-4 rounded-xl border border-slate-100 bg-white hover:shadow-md transition">
                    <div className="flex items-start justify-between mb-2">
                      <span className="px-2 py-0.5 bg-purple-50 text-purple-700 text-xs font-bold rounded">{c.subject}</span>
                      <span className="text-sm font-bold text-slate-900">{"₹"}{c.price}</span>
                    </div>
                    <h4 className="font-bold text-slate-900 mb-1">{c.title}</h4>
                    <p className="text-sm text-slate-500 line-clamp-2 mb-3">{c.description}</p>
                    <div className="flex gap-2 pt-2 border-t border-slate-50">
                      <Link href={`/courses/${c.id}`} target="_blank" className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-secondary transition"><Eye className="w-3 h-3" /> Preview</Link>
                      <span className="text-slate-200">|</span>
                      <Link href={`/dashboard/courses/${c.id}/edit`} className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-primary transition"><Edit3 className="w-3 h-3" /> Edit</Link>
                      <span className="text-slate-200">|</span>
                      <button onClick={() => { const url = `${window.location.origin}/courses/${c.id}`; navigator.clipboard.writeText(url); alert('Course link copied!'); }} className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-green-600 transition"><Share2 className="w-3 h-3" /> Share</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardCard>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h3 className="font-bold text-slate-900 mb-4">Quick Actions</h3>
            <div className="space-y-2">
              <QuickAction href="/tutor-profile" label="Edit Profile" icon={<Edit3 className="w-4 h-4" />} />
              <QuickAction href="/dashboard/courses/create" label="Create Course" icon={<PlusCircle className="w-4 h-4" />} color="purple" />
              <QuickAction href="/tutor-payments" label="View Earnings" icon={<DollarSign className="w-4 h-4" />} color="green" />
              <QuickAction href="/dashboard/availability" label="Manage Availability" icon={<Calendar className="w-4 h-4" />} color="blue" />
            </div>
          </div>

          {/* Recent Reviews */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-500" /> Recent Reviews
            </h3>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">No reviews yet. Keep teaching!</p>
            ) : (
              <div className="space-y-3">
                {reviews.slice(0, 5).map(r => (
                  <div key={r.id} className="border-b border-slate-50 pb-3 last:border-0">
                    <div className="flex items-center gap-1 mb-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3 h-3 ${i < r.rating ? 'text-yellow-400 fill-yellow-400' : 'text-slate-200'}`} />
                      ))}
                      <span className="text-xs text-slate-400 ml-1">{r.rating}/5</span>
                    </div>
                    <p className="text-sm text-slate-700 line-clamp-2">{r.comment}</p>
                    <p className="text-xs text-slate-400 mt-1">{r.studentName}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* My Students */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-500" /> My Students
            </h3>
            {(() => {
              const studentMap = new Map<string, { name: string; sessions: number }>();
              bookings.filter(b => b.studentId).forEach(b => {
                const existing = studentMap.get(b.studentId!);
                if (existing) {
                  existing.sessions++;
                } else {
                  studentMap.set(b.studentId!, { name: b.studentName || 'Student', sessions: 1 });
                }
              });
              const students = Array.from(studentMap.entries());
              if (students.length === 0) return <p className="text-sm text-slate-500">No students yet.</p>;
              return (
                <div className="space-y-2">
                  {students.slice(0, 8).map(([id, s]) => (
                    <div key={id} className="flex items-center justify-between py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 text-xs font-bold">
                          {s.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-medium text-slate-700">{s.name}</span>
                      </div>
                      <span className="text-xs text-slate-400">{s.sessions} session{s.sessions !== 1 ? 's' : ''}</span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────── STUDENT DASHBOARD ───────────── */
function StudentDashboard({ bookings, userData, onCancel }: {
  bookings: Booking[];
  userData: any;
  onCancel: (id: string) => void;
}) {
  return (
    <div className="grid md:grid-cols-3 gap-8">
      <div className="md:col-span-2 space-y-6">
        <DashboardCard title="Upcoming Sessions" icon={<Calendar className="w-5 h-5 text-primary" />}>
          {bookings.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-900 mb-2">No bookings yet</h3>
              <p className="text-slate-500 mb-6">Find a tutor and book your first lesson!</p>
              <Link href="/tutors">
                <button className="px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition shadow-lg shadow-primary/20">Find a Tutor</button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map(b => (
                <div key={b.id} className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 rounded-xl border border-slate-100 hover:border-primary/30 hover:shadow-md transition bg-white group gap-3">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                      <Video className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{b.tutorName || 'Tutor'}</h3>
                      <div className="flex items-center gap-2 text-sm text-slate-500">
                        <Clock className="w-4 h-4" />
                        <span>{formatSlot(b)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={b.status} />
                    {b.status === 'pending_payment' && (
                      <Link href={`/payment/${b.id}`}>
                        <button className="px-4 py-2 bg-primary text-white text-sm font-bold rounded-lg hover:bg-primary-dark transition">Pay Now</button>
                      </Link>
                    )}
                    {b.status === 'confirmed' && (
                      <Link href={`/classroom/${b.id}`}>
                        <button className="px-4 py-2 bg-slate-50 text-slate-600 text-sm font-bold rounded-lg hover:bg-primary hover:text-white transition">Join</button>
                      </Link>
                    )}
                    {b.status !== 'cancelled' && (
                      <button onClick={() => onCancel(b.id)} className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition" title="Cancel">
                        <XCircle className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashboardCard>
      </div>

      <div className="space-y-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h3 className="font-bold text-slate-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <QuickAction href="/tutors" label="Browse Tutors" />
            <QuickAction href="/profile" label="My Profile" />
            <QuickAction href="/ai-helper" label="AI Homework Helper" icon={<Sparkles className="w-4 h-4" />} color="purple" />
            <QuickAction href="/quiz" label="AI Quiz Generator" icon={<BrainCircuit className="w-4 h-4" />} color="indigo" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-primary to-secondary rounded-2xl p-6 text-white shadow-lg">
          <h3 className="font-bold text-lg mb-2">Need Help?</h3>
          <p className="text-white/80 text-sm mb-4">Contact our support team for any issues with your bookings.</p>
          <button className="w-full py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-bold transition backdrop-blur-sm">Contact Support</button>
        </div>
      </div>
    </div>
  );
}

/* ───────────── SHARED COMPONENTS ───────────── */

function StatCard({ icon, label, value, color, sub }: { icon: React.ReactNode; label: string; value: string; color: string; sub?: string }) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    purple: 'bg-purple-50 text-purple-600',
    teal: 'bg-teal-50 text-teal-600',
  };
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${colors[color] || colors.blue}`}>{icon}</div>
      <p className="text-sm text-slate-500 font-medium">{label}</p>
      <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </div>
  );
}

function DashboardCard({ title, icon, children, badge, badgeColor, action }: {
  title: string; icon: React.ReactNode; children: React.ReactNode; badge?: string; badgeColor?: string; action?: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">{icon} {title}</h2>
        <div className="flex items-center gap-3">
          {badge && <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${badgeColor === 'amber' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>{badge}</span>}
          {action}
        </div>
      </div>
      {children}
    </div>
  );
}

function EmptyState({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
      <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mx-auto mb-3">{icon}</div>
      <p className="font-bold text-slate-900">{title}</p>
      <p className="text-sm text-slate-500">{subtitle}</p>
    </div>
  );
}

function QuickAction({ href, label, icon, color }: { href: string; label: string; icon?: React.ReactNode; color?: string }) {
  const colorClasses: Record<string, string> = {
    purple: 'bg-purple-50 text-purple-700 border-purple-100 hover:bg-purple-100',
    green: 'bg-green-50 text-green-700 border-green-100 hover:bg-green-100',
    blue: 'bg-blue-50 text-blue-700 border-blue-100 hover:bg-blue-100',
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100 hover:bg-indigo-100',
  };
  const cls = color ? `${colorClasses[color]} border` : 'bg-slate-50 text-slate-600 hover:bg-primary/5 hover:text-primary';
  return (
    <Link href={href} className={`block w-full p-3 rounded-xl transition flex items-center justify-between group ${cls}`}>
      <span className="font-medium flex items-center gap-2">{icon} {label}</span>
      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
    </Link>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    confirmed: 'bg-green-50 text-green-600 border-green-100',
    cancelled: 'bg-red-50 text-red-600 border-red-100',
    pending_payment: 'bg-orange-50 text-orange-600 border-orange-100',
    pending: 'bg-yellow-50 text-yellow-600 border-yellow-100',
    completed: 'bg-blue-50 text-blue-600 border-blue-100',
  };
  const label = status === 'pending_payment' ? 'PAYMENT PENDING' : status.toUpperCase();
  return <span className={`px-3 py-1 text-xs font-bold rounded-full border ${styles[status] || 'bg-slate-50 text-slate-600 border-slate-100'}`}>{label}</span>;
}

function formatSlot(b: Booking): string {
  if (b.startTime) {
    try {
      const d = new Date(b.startTime);
      if (!isNaN(d.getTime())) return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {}
  }
  return b.slot || 'TBD';
}

'use client';

import { useEffect, useState } from 'react';
import { db, auth } from '@/lib/firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BarChart3, Users, DollarSign, BookOpen, Star, TrendingUp,
  Plus, ArrowRight, Eye, Video, FileText, Crown, Settings
} from 'lucide-react';

interface DashboardStats {
  totalMembers: number;
  totalRevenue: number;
  totalCourses: number;
  avgRating: number;
  reviewCount: number;
  pendingBookings: number;
}

export default function CreatorDashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [userData, setUserData] = useState<any>(null);
  const [stats, setStats] = useState<DashboardStats>({
    totalMembers: 0, totalRevenue: 0, totalCourses: 0,
    avgRating: 0, reviewCount: 0, pendingBookings: 0,
  });
  const [recentBookings, setRecentBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push('/login');
        return;
      }
      setUser(currentUser);
      await loadDashboard(currentUser.uid);
    });
    return () => unsubscribe();
  }, [router]);

  const loadDashboard = async (uid: string) => {
    try {
      // Load user profile
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (!userDoc.exists()) return;
      const profile = userDoc.data();
      setUserData(profile);

      // Check if creator onboarding is complete
      if (!profile.brandName && profile.role === 'creator') {
        router.push('/creator-onboarding');
        return;
      }

      // Load bookings
      const bookingsQ = query(collection(db, 'bookings'), where('tutorId', '==', uid));
      const bookingsSnap = await getDocs(bookingsQ);
      const allBookings = bookingsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

      // Load courses
      const coursesQ = query(collection(db, 'courses'), where('tutorId', '==', uid));
      const coursesSnap = await getDocs(coursesQ);

      // Load reviews
      const reviewsQ = query(collection(db, 'reviews'), where('teacherId', '==', uid));
      const reviewsSnap = await getDocs(reviewsQ);
      const reviews = reviewsSnap.docs.map(d => d.data());

      // Calculate stats
      const uniqueStudents = new Set(allBookings.map((b: any) => b.studentId)).size;
      const completed = allBookings.filter((b: any) => b.status === 'completed');
      const totalEarnings = completed.reduce((sum: number, b: any) => sum + (b.price || 0), 0);
      const pending = allBookings.filter((b: any) => b.status === 'awaiting_confirmation');
      const avgRating = reviews.length > 0
        ? reviews.reduce((s, r: any) => s + r.rating, 0) / reviews.length : 0;

      setStats({
        totalMembers: uniqueStudents,
        totalRevenue: totalEarnings,
        totalCourses: coursesSnap.size,
        avgRating: Math.round(avgRating * 10) / 10,
        reviewCount: reviews.length,
        pendingBookings: pending.length,
      });

      setRecentBookings(allBookings
        .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5));
    } catch (err) {
      console.error('Error loading creator dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </main>
    );
  }

  const tier = userData?.subscriptionTier || 'free';

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {userData?.brandName || 'Creator Dashboard'}
            </h1>
            {userData?.tagline && (
              <p className="text-gray-600 mt-1">{userData.tagline}</p>
            )}
          </div>
          <div className="flex gap-3 mt-4 sm:mt-0">
            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
              tier === 'business' ? 'bg-purple-100 text-purple-700' :
              tier === 'pro' ? 'bg-blue-100 text-blue-700' :
              'bg-gray-100 text-gray-600'
            }`}>
              <Crown className="w-3.5 h-3.5" />
              {tier.charAt(0).toUpperCase() + tier.slice(1)} Plan
            </span>
            <Link href="/creator/pricing" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">
              Upgrade <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Members', value: stats.totalMembers, icon: Users, color: 'blue' },
            { label: 'Revenue', value: `$${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, color: 'green' },
            { label: 'Courses', value: stats.totalCourses, icon: BookOpen, color: 'purple' },
            { label: 'Rating', value: stats.avgRating > 0 ? `${stats.avgRating} (${stats.reviewCount})` : 'No reviews', icon: Star, color: 'yellow' },
          ].map(stat => (
            <div key={stat.label} className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">{stat.label}</span>
                <stat.icon className={`w-5 h-5 text-${stat.color}-500`} />
              </div>
              <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Link href="/dashboard/courses/create" className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:border-blue-300 transition-colors flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
              <Plus className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Create Course</p>
              <p className="text-sm text-gray-500">Build and sell a new course</p>
            </div>
          </Link>
          <Link href="/tutor-payments" className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:border-green-300 transition-colors flex items-center gap-4">
            <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Payouts</p>
              <p className="text-sm text-gray-500">View earnings &amp; request payouts</p>
            </div>
          </Link>
          <Link href="/instructor-profile" className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:border-purple-300 transition-colors flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-50 rounded-lg flex items-center justify-center">
              <Settings className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Edit Profile</p>
              <p className="text-sm text-gray-500">Update your creator brand</p>
            </div>
          </Link>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Recent Bookings</h2>
            {stats.pendingBookings > 0 && (
              <span className="bg-orange-100 text-orange-700 text-sm px-2 py-0.5 rounded-full">
                {stats.pendingBookings} pending
              </span>
            )}
          </div>
          {recentBookings.length === 0 ? (
            <div className="px-6 py-12 text-center text-gray-500">
              <BookOpen className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No bookings yet. Create courses and share with your audience!</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentBookings.map((booking: any) => (
                <div key={booking.id} className="px-6 py-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      Booking #{booking.id.slice(0, 8)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {booking.startTime ? new Date(booking.startTime).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium">
                      {booking.price} {booking.currency}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      booking.status === 'completed' ? 'bg-green-100 text-green-700' :
                      booking.status === 'confirmed' ? 'bg-blue-100 text-blue-700' :
                      booking.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {booking.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
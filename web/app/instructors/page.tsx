'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Navbar from '@/components/layout/Navbar';
import Link from 'next/link';
import {
  Search,
  Star,
  Users,
  BookOpen,
  GraduationCap,
  Filter,
  ChevronDown,
  Clock,
  Shield,
  CheckCircle,
  Award,
  User,
} from 'lucide-react';

interface InstructorProfile {
  id: string;
  name: string;
  headline: string;
  bio: string;
  photoURL: string;
  subjects: string[];
  boards: string[];
  standards: string[];
  mode: string[];
  education: string;
  experience: number;
  languages: string[];
  hourlyRate: number;
  currency: string;
  rating: number;
  reviewCount: number;
  studentCount: number;
  verified: boolean;
}

const SUBJECTS = [
  'All Subjects',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Hindi',
  'Social Science',
  'Malayalam',
  'Computer Science',
  'Economics',
  'Accountancy',
];

const BOARDS = ['All Boards', 'CBSE', 'Kerala State Board'];

const SORT_OPTIONS = [
  { label: 'Rating', value: 'rating' },
  { label: 'Experience', value: 'experience' },
  { label: 'Price: Low-High', value: 'price-asc' },
  { label: 'Price: High-Low', value: 'price-desc' },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]['value'];

function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 animate-pulse">
      <div className="flex flex-col items-center">
        <div className="w-20 h-20 bg-slate-200 rounded-full mb-4" />
        <div className="h-5 bg-slate-200 rounded w-32 mb-2" />
        <div className="h-4 bg-slate-200 rounded w-48 mb-4" />
        <div className="flex gap-2 mb-4">
          <div className="h-6 bg-slate-200 rounded-full w-16" />
          <div className="h-6 bg-slate-200 rounded-full w-16" />
          <div className="h-6 bg-slate-200 rounded-full w-16" />
        </div>
        <div className="h-4 bg-slate-200 rounded w-full mb-2" />
        <div className="h-4 bg-slate-200 rounded w-24" />
      </div>
    </div>
  );
}

export default function InstructorsPage() {
  const [instructors, setInstructors] = useState<InstructorProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All Subjects');
  const [selectedBoard, setSelectedBoard] = useState('All Boards');
  const [sortBy, setSortBy] = useState<SortValue>('rating');

  useEffect(() => {
    async function fetchInstructors() {
      try {
        const snapshot = await getDocs(query(collection(db, 'users'), where('role', '==', 'teacher')));
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          name: '',
          headline: '',
          bio: '',
          photoURL: '',
          subjects: [],
          boards: [],
          standards: [],
          mode: [],
          education: '',
          experience: 0,
          languages: [],
          hourlyRate: 0,
          currency: 'INR',
          rating: 0,
          reviewCount: 0,
          studentCount: 0,
          verified: false,
          ...doc.data(),
        })) as InstructorProfile[];
        setInstructors(data);
      } catch (error) {
        console.error('Error fetching instructors:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchInstructors();
  }, []);

  const filtered = instructors
    .filter((p) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.subjects.some((s) => s.toLowerCase().includes(q));
      const matchesSubject =
        selectedSubject === 'All Subjects' || p.subjects.includes(selectedSubject);
      const matchesBoard =
        selectedBoard === 'All Boards' || p.boards.includes(selectedBoard);
      return matchesSearch && matchesSubject && matchesBoard;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'rating':
          return b.rating - a.rating;
        case 'experience':
          return b.experience - a.experience;
        case 'price-asc':
          return a.hourlyRate - b.hourlyRate;
        case 'price-desc':
          return b.hourlyRate - a.hourlyRate;
        default:
          return 0;
      }
    });

  return (
    <main className="min-h-screen bg-slate-50">
      <Navbar />

      {/* Header */}
      <section className="bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
          <div className="inline-flex items-center gap-2 bg-accent-light/20 text-primary-dark rounded-full px-4 py-1.5 text-sm font-medium mb-4">
            <GraduationCap className="w-4 h-4" />
            Browse Instructors
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-3">Our Instructors</h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Find the perfect instructor to guide your learning journey. Browse verified
            educators across subjects, boards, and experience levels.
          </p>
        </div>
      </section>

      {/* Filters bar */}
      <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name or subject..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent"
              />
            </div>

            {/* Subject dropdown */}
            <div className="relative">
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="appearance-none pl-4 pr-9 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent cursor-pointer"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>

            {/* Board dropdown */}
            <div className="relative">
              <select
                value={selectedBoard}
                onChange={(e) => setSelectedBoard(e.target.value)}
                className="appearance-none pl-4 pr-9 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent cursor-pointer"
              >
                {BOARDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>

            {/* Sort dropdown */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortValue)}
                className="appearance-none pl-4 pr-9 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent cursor-pointer"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Results count */}
        {!loading && (
          <p className="text-sm text-slate-500 mb-6">
            Showing <span className="font-semibold text-slate-700">{filtered.length}</span>{' '}
            instructor{filtered.length !== 1 ? 's' : ''}
          </p>
        )}

        {/* Loading skeletons */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && filtered.length === 0 && (
          <div className="text-center py-20">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-1">No instructors found</h3>
            <p className="text-slate-500 text-sm">
              Try adjusting your search or filters to find what you&apos;re looking for.
            </p>
          </div>
        )}

        {/* Cards grid */}
        {!loading && filtered.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((profile) => (
              <Link
                key={profile.id}
                href={`/instructors/${profile.id}`}
                className="group bg-white rounded-2xl border border-slate-100 overflow-hidden hover:shadow-xl hover:scale-[1.02] transition-all duration-200"
              >
                <div className="p-6 flex flex-col items-center text-center">
                  {/* Photo */}
                  {profile.photoURL ? (
                    <img
                      src={profile.photoURL}
                      alt={profile.name}
                      className="w-20 h-20 rounded-full object-cover mb-4"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-accent-light/30 rounded-full flex items-center justify-center mb-4">
                      <User className="w-8 h-8 text-secondary" />
                    </div>
                  )}

                  {/* Name + verified */}
                  <div className="flex items-center gap-1.5 mb-1">
                    <h3 className="text-lg font-bold text-slate-900">{profile.name}</h3>
                    {profile.verified && (
                      <CheckCircle className="w-4 h-4 text-secondary flex-shrink-0" />
                    )}
                  </div>

                  {/* Headline */}
                  {profile.headline && (
                    <p className="text-sm text-slate-500 mb-3 line-clamp-1">{profile.headline}</p>
                  )}

                  {/* Subject chips */}
                  {profile.subjects.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-1.5 mb-4">
                      {profile.subjects.slice(0, 3).map((s) => (
                        <span
                          key={s}
                          className="bg-accent-light/20 text-primary-dark rounded-full px-2.5 py-0.5 text-xs font-medium"
                        >
                          {s}
                        </span>
                      ))}
                      {profile.subjects.length > 3 && (
                        <span className="bg-slate-100 text-slate-500 rounded-full px-2.5 py-0.5 text-xs font-medium">
                          +{profile.subjects.length - 3} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* Stats row */}
                  <div className="flex items-center justify-center gap-4 text-sm text-slate-600 mb-3">
                    <span className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-amber-400" />
                      {profile.rating > 0 ? profile.rating.toFixed(1) : 'New'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4 text-slate-400" />
                      {profile.experience}y
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4 text-slate-400" />
                      {profile.studentCount}
                    </span>
                  </div>

                  {/* Price */}
                  <p className="text-lg font-bold text-secondary mb-3">
                    {"₹"}{profile.hourlyRate}/hr
                  </p>

                  {/* Board badges */}
                  {profile.boards.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {profile.boards.map((b) => (
                        <span
                          key={b}
                          className="bg-slate-100 text-slate-600 rounded-full px-2 py-0.5 text-xs"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

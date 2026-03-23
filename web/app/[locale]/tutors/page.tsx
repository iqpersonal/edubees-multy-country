'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { db, isFirebaseAvailable } from '@/lib/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { ArrowLeft, Star, MapPin, BookOpen } from 'lucide-react';
import Link from 'next/link';
import { ListSkeleton } from '@/components/Skeletons';
import SearchFilters, { FilterOptions } from '@/components/SearchFilters';
import { filterAndSearchTutors } from '@/lib/utils/filterTutors';

interface Tutor {
    id: string;
    name?: string;
    email?: string;
    bio?: string;
    subjects?: string[];
    hourlyRate?: number;
    currency?: string;
    rating?: number;
    verified?: boolean;
    curriculum?: string[];
    expertise?: string[];
}

export default function TutorsPage() {
    const params = useParams();
    const locale = (params?.locale as string) || 'en';
    
    const [tutors, setTutors] = useState<Tutor[]>([]);
    const [filteredTutors, setFilteredTutors] = useState<Tutor[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState<FilterOptions>({
        subjects: [],
        minRating: 0,
        maxPrice: 1000,
        verified: false,
        curriculum: [],
    });

    useEffect(() => {
        async function fetchTutors() {
            try {
                // Check if Firebase is configured
                if (!isFirebaseAvailable()) {
                    setError('Firebase not configured. Please add credentials to .env.local');
                    setLoading(false);
                    return;
                }
                // Query users collection where role is 'tutor'
                // Note: Ensure you have a composite index if you add more filters
                // For now, we just fetch all users and filter client side if needed, 
                // but better to use 'where' clause if 'role' field exists.
                // Our seed data puts tutors in 'users' collection with role: 'tutor' (or we put them there).
                // Let's assume the seed script put them in 'users' collection.

                // Wait, in the seed script I wasn't 100% sure if I put them in 'users' or 'tutors'.
                // I wrote: const ref = db.collection('users').doc(tutor.id); 
                // So they are in 'users' collection.

                const q = query(collection(db, 'users'), where('role', '==', 'tutor'));
                const querySnapshot = await getDocs(q);

                const fetchedTutors: Tutor[] = [];
                querySnapshot.forEach((doc) => {
                    fetchedTutors.push({ id: doc.id, ...doc.data() } as Tutor);
                });

                setTutors(fetchedTutors);
                setFilteredTutors(fetchedTutors);
            } catch (err) {
                console.error("Error fetching tutors:", err);
                setError("Failed to load tutors. Please try again later.");
            } finally {
                setLoading(false);
            }
        }

        fetchTutors();
    }, []);

    // Apply filters and search
    useEffect(() => {
        const filtered = filterAndSearchTutors(tutors, searchQuery, filters);
        setFilteredTutors(filtered);
    }, [tutors, searchQuery, filters]);

    const handleSearch = (query: string) => {
        setSearchQuery(query);
    };

    const handleFilter = (newFilters: FilterOptions) => {
        setFilters(newFilters);
    };

    return (
        <main className="min-h-screen bg-slate-50">
            {/* Navbar */}
            <nav className="w-full py-6 px-8 flex justify-between items-center bg-white sticky top-0 z-50 border-b border-slate-100">
                <div className="flex items-center gap-4">
                    <Link href="/" className="p-2 hover:bg-slate-100 rounded-full transition">
                        <ArrowLeft className="w-6 h-6 text-slate-600" />
                    </Link>
                    <div className="text-2xl font-bold text-primary flex items-center gap-2">
                        <BookOpen className="w-8 h-8" />
                        <span>Talimi Tutors</span>
                    </div>
                </div>
            </nav>

            <div className="max-w-7xl mx-auto px-8 py-12">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-slate-900">Find Your Perfect Tutor</h1>
                    <p className="text-slate-600 mt-2">Browse our verified tutors for Saudi National Curriculum and IGCSE.</p>
                </div>

                <SearchFilters onSearch={handleSearch} onFilter={handleFilter} />

                {loading ? (
                    <ListSkeleton count={6} type="tutor" />
                ) : error ? (
                    <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100">
                        {error}
                    </div>
                ) : tutors.length === 0 ? (
                    <div className="text-center py-20 text-slate-500">
                        No tutors found at the moment. Check back soon!
                    </div>
                ) : filteredTutors.length === 0 ? (
                    <div className="text-center py-20 text-slate-500">
                        <p className="text-lg font-semibold mb-2">No tutors match your search criteria</p>
                        <p className="text-sm">Try adjusting your filters or search query</p>
                    </div>
                ) : (
                    <>
                        <div className="mb-4 text-sm text-slate-600">
                            Showing {filteredTutors.length} of {tutors.length} tutors
                        </div>
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredTutors.map((tutor) => (
                            <div key={tutor.id} className="bg-white rounded-2xl p-6 border border-slate-100 hover:shadow-lg transition group">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 font-bold text-xl">
                                            {tutor.name?.charAt(0) || '?'}
                                        </div>
                                        <div>
                                            <Link href={`/${locale}/tutors/${tutor.id}`}>
                                                <h3 className="font-bold text-slate-900 group-hover:text-primary transition cursor-pointer">{tutor.name || 'Unknown Tutor'}</h3>
                                            </Link>
                                            <div className="flex items-center gap-1 text-yellow-500 text-sm">
                                                <Star className="w-4 h-4 fill-current" />
                                                <span className="font-medium">{tutor.rating || 'N/A'}</span>
                                            </div>
                                        </div>
                                    </div>
                                    {tutor.verified && (
                                        <span className="px-2 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded-full border border-blue-100">
                                            VERIFIED
                                        </span>
                                    )}
                                </div>

                                <p className="text-slate-600 text-sm mb-6 line-clamp-2 h-10">
                                    {tutor.bio || 'No bio available'}
                                </p>

                                <div className="flex flex-wrap gap-2 mb-6">
                                    {tutor.subjects?.map((subject) => (
                                        <span key={subject} className="px-3 py-1 bg-slate-50 text-slate-600 text-xs rounded-full border border-slate-200">
                                            {subject}
                                        </span>
                                    ))}
                                </div>

                                <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                                    <div>
                                        <span className="text-lg font-bold text-slate-900">{tutor.hourlyRate || 'TBD'} {tutor.currency || ''}</span>
                                        <span className="text-slate-400 text-sm">/hr</span>
                                    </div>
                                    <Link href={`/${locale}/tutors/${tutor.id}`}>
                                        <button className="px-4 py-2 bg-primary text-white text-sm font-bold rounded-lg hover:bg-primary-dark transition">
                                            View Profile
                                        </button>
                                    </Link>
                                </div>
                            </div>
                        ))}
                        </div>
                    </>
                )}
            </div>
        </main>
    );
}

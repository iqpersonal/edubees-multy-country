import { getFirestoreDb } from '@/lib/firebase';
import {
  collection,
  query,
  where,
  getDocs,
  Query,
  DocumentData,
  limit,
  startAfter,
  orderBy,
} from 'firebase/firestore';
import { NextRequest, NextResponse } from 'next/server';
import type { FilterParams, TutorListResponse, TutorCardProps } from '@/types/tutor';
import { validateTutorFilters, createValidationError, API_LIMITS } from '@/lib/api/validation';
import { checkRateLimit } from '@/lib/api/auth';

export async function GET(request: NextRequest) {
  try {
    // Apply rate limiting (public endpoint, more lenient)
    const rateLimit = checkRateLimit(request, 'search');
    if (rateLimit.limited) {
      return rateLimit.response!;
    }

    const searchParams = request.nextUrl.searchParams;

    // Convert search params to object for validation
    const filterParams = {
      search: searchParams.get('search') || undefined,
      curriculum: searchParams.getAll('curriculum') || undefined,
      languages: searchParams.getAll('languages') || undefined,
      minRate: searchParams.get('minRate') || undefined,
      maxRate: searchParams.get('maxRate') || undefined,
      minExperience: searchParams.get('minExperience') || undefined,
      minRating: searchParams.get('minRating') || undefined,
      maxPrice: searchParams.get('maxPrice') || undefined,
      teachingPreference: searchParams.get('teachingPreference') || undefined,
      sortBy: searchParams.get('sortBy') || 'popular',
      limit: searchParams.get('limit') || '20',
      offset: searchParams.get('offset') || '0',
    };

    // Validate query parameters
    const validation = validateTutorFilters(filterParams);
    if (!validation.valid) {
      const errorMessage = createValidationError(validation.errors);
      console.warn('Tutor filter validation failed:', validation.errors);
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    // Use sanitized parameters
    const curriculum = validation.sanitized?.curriculum || [];
    const languages = validation.sanitized?.languages || [];
    const minRate = validation.sanitized?.minRate;
    const maxRate = validation.sanitized?.maxRate;
    const minExperience = validation.sanitized?.minExperience;
    const minRating = validation.sanitized?.minRating;
    const teachingPreference = searchParams.get('teachingPreference') || undefined;
    const search = validation.sanitized?.search;
    const sortBy = filterParams.sortBy as string;
    const pageSize = validation.sanitized?.pageSize || Math.min(parseInt(filterParams.limit as string) || 20, API_LIMITS.MAX_PAGINATION_SIZE);
    const offset = validation.sanitized?.offset || parseInt(filterParams.offset as string) || 0;

    const db = getFirestoreDb();
    if (!db) {
      return NextResponse.json({ error: 'Firebase not configured' }, { status: 503 });
    }

    const constraints: any[] = [where('isActive', '==', true)];

    if (minRate !== undefined) {
      constraints.push(where('hourlyRate', '>=', minRate));
    }
    if (maxRate !== undefined) {
      constraints.push(where('hourlyRate', '<=', maxRate));
    }
    if (minExperience !== undefined) {
      constraints.push(where('yearsOfExperience', '>=', minExperience));
    }
    if (minRating !== undefined) {
      constraints.push(where('averageRating', '>=', minRating));
    }
    if (teachingPreference) {
      constraints.push(where('teachingPreferences', 'array-contains', teachingPreference));
    }
    if (curriculum.length > 0) {
      constraints.push(where('curriculums', 'array-contains-any', curriculum));
    }

    let orderByClause: any[] = [];
    switch (sortBy) {
      case 'rated':
        orderByClause = [orderBy('averageRating', 'desc'), orderBy('createdAt', 'desc')];
        break;
      case 'price':
        orderByClause = [orderBy('hourlyRate', 'asc'), orderBy('createdAt', 'desc')];
        break;
      case 'experience':
        orderByClause = [orderBy('yearsOfExperience', 'desc'), orderBy('createdAt', 'desc')];
        break;
      case 'popular':
      default:
        orderByClause = [orderBy('studentCount', 'desc'), orderBy('createdAt', 'desc')];
    }

    let tutorQuery: Query<DocumentData>;
    if (constraints.length > 0 && orderByClause.length > 0) {
      tutorQuery = query(collection(db, 'tutors'), ...constraints, ...orderByClause);
    } else {
      tutorQuery = query(collection(db, 'tutors'), ...orderByClause);
    }

    const snapshot = await getDocs(tutorQuery);
    let allTutors: any[] = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    if (languages.length > 0) {
      allTutors = allTutors.filter((tutor) =>
        tutor.languages?.some((lang: any) => languages.includes(lang.language))
      );
    }

    if (search) {
      allTutors = allTutors.filter(
        (tutor) =>
          tutor.name?.toLowerCase().includes(search) ||
          tutor.bio?.toLowerCase().includes(search)
      );
    }

    const total = allTutors.length;
    const tutors = allTutors.slice(offset, offset + pageSize).map((tutor) => ({
      id: tutor.id,
      name: tutor.name,
      profilePictureUrl: tutor.profilePictureUrl,
      bio: tutor.bio?.substring(0, 150) + '...',
      hourlyRate: tutor.hourlyRate,
      averageRating: tutor.averageRating,
      yearsOfExperience: tutor.yearsOfExperience,
      curriculums: tutor.curriculums,
      reviewCount: tutor.reviewCount,
    })) as TutorCardProps[];

    const response: TutorListResponse = {
      tutors,
      total,
      hasMore: offset + pageSize < total,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching tutors:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tutors' },
      { status: 500 }
    );
  }
}

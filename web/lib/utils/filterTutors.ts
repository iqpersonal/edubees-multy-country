import { FilterOptions } from '@/components/SearchFilters';

export interface Tutor {
    id: string;
    name?: string;
    email?: string;
    bio?: string;
    subjects?: string[];
    curriculum?: string[];
    hourlyRate?: number;
    currency?: string;
    rating?: number;
    verified?: boolean;
    expertise?: string[];
}

export function filterAndSearchTutors(
    tutors: Tutor[],
    searchQuery: string,
    filters: FilterOptions
): Tutor[] {
    return tutors.filter((tutor) => {
        // Search filter
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            const matchesName = tutor.name?.toLowerCase().includes(query);
            const matchesBio = tutor.bio?.toLowerCase().includes(query);
            const matchesSubjects = tutor.subjects?.some(s => s.toLowerCase().includes(query));
            const matchesExpertise = tutor.expertise?.some(e => e.toLowerCase().includes(query));
            
            if (!matchesName && !matchesBio && !matchesSubjects && !matchesExpertise) {
                return false;
            }
        }

        // Subject filter
        if (filters.subjects.length > 0) {
            const hasMatchingSubject = filters.subjects.some(filterSubject =>
                tutor.subjects?.some(tutorSubject => 
                    tutorSubject.toLowerCase().includes(filterSubject.toLowerCase())
                )
            );
            if (!hasMatchingSubject) return false;
        }

        // Curriculum filter
        if (filters.curriculum.length > 0) {
            if (!tutor.curriculum || tutor.curriculum.length === 0) return false;
            const hasMatchingCurriculum = filters.curriculum.some(filterCurr =>
                tutor.curriculum?.some(tutorCurr => 
                    tutorCurr.toLowerCase().includes(filterCurr.toLowerCase())
                )
            );
            if (!hasMatchingCurriculum) return false;
        }

        // Rating filter
        if (filters.minRating > 0) {
            if (!tutor.rating || tutor.rating < filters.minRating) return false;
        }

        // Price filter
        if (filters.maxPrice < 1000) {
            if (!tutor.hourlyRate || tutor.hourlyRate > filters.maxPrice) return false;
        }

        // Verified filter
        if (filters.verified && !tutor.verified) {
            return false;
        }

        return true;
    });
}

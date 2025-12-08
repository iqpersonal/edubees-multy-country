import { db } from '@/lib/firebase';
import { logger } from '@/lib/utils/logger';
import { 
    collection, 
    addDoc, 
    query, 
    where, 
    getDocs, 
    orderBy, 
    limit,
    Timestamp,
    updateDoc,
    doc,
    getDoc
} from 'firebase/firestore';

export interface Review {
    id?: string;
    tutorId: string;
    studentId: string;
    studentName: string;
    rating: number;
    comment: string;
    createdAt: Date;
}

export interface ReviewStats {
    averageRating: number;
    totalReviews: number;
    ratingDistribution: {
        5: number;
        4: number;
        3: number;
        2: number;
        1: number;
    };
}

/**
 * Submit a review for a tutor
 */
export async function submitReview(review: Omit<Review, 'id' | 'createdAt'>): Promise<string> {
    try {
        // Check if student has already reviewed this tutor
        const existingReviewQuery = query(
            collection(db, 'reviews'),
            where('tutorId', '==', review.tutorId),
            where('studentId', '==', review.studentId)
        );
        const existingReviews = await getDocs(existingReviewQuery);

        if (!existingReviews.empty) {
            throw new Error('You have already reviewed this tutor');
        }

        // Add review
        const docRef = await addDoc(collection(db, 'reviews'), {
            ...review,
            createdAt: Timestamp.now()
        });

        // Update tutor's rating
        await updateTutorRating(review.tutorId);

        return docRef.id;
    } catch (error) {
        logger.error('Error submitting review', error);
        throw error;
    }
}

/**
 * Get reviews for a tutor
 */
export async function getTutorReviews(
    tutorId: string, 
    limitCount: number = 10
): Promise<Review[]> {
    try {
        const q = query(
            collection(db, 'reviews'),
            where('tutorId', '==', tutorId),
            orderBy('createdAt', 'desc'),
            limit(limitCount)
        );

        const querySnapshot = await getDocs(q);
        const reviews: Review[] = [];

        querySnapshot.forEach((doc) => {
            const data = doc.data();
            reviews.push({
                id: doc.id,
                ...data,
                createdAt: data.createdAt.toDate()
            } as Review);
        });

        return reviews;
    } catch (error) {
        logger.error('Error fetching reviews', error);
        throw error;
    }
}

/**
 * Get review statistics for a tutor
 */
export async function getTutorReviewStats(tutorId: string): Promise<ReviewStats> {
    try {
        const q = query(
            collection(db, 'reviews'),
            where('tutorId', '==', tutorId)
        );

        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
            return {
                averageRating: 0,
                totalReviews: 0,
                ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
            };
        }

        let totalRating = 0;
        const distribution: ReviewStats['ratingDistribution'] = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

        querySnapshot.forEach((doc) => {
            const review = doc.data() as Review;
            totalRating += review.rating;
            distribution[review.rating as keyof typeof distribution]++;
        });

        const totalReviews = querySnapshot.size;
        const averageRating = parseFloat((totalRating / totalReviews).toFixed(1));

        return {
            averageRating,
            totalReviews,
            ratingDistribution: distribution
        };
    } catch (error) {
        logger.error('Error fetching review stats', error);
        throw error;
    }
}

/**
 * Update tutor's overall rating based on all reviews
 */
async function updateTutorRating(tutorId: string): Promise<void> {
    try {
        const stats = await getTutorReviewStats(tutorId);
        const tutorRef = doc(db, 'users', tutorId);
        
        await updateDoc(tutorRef, {
            rating: stats.averageRating,
            totalReviews: stats.totalReviews
        });
    } catch (error) {
        logger.error('Error updating tutor rating', error);
        throw error;
    }
}

/**
 * Check if a student has already reviewed a tutor
 */
export async function hasUserReviewedTutor(
    tutorId: string, 
    studentId: string
): Promise<boolean> {
    try {
        const q = query(
            collection(db, 'reviews'),
            where('tutorId', '==', tutorId),
            where('studentId', '==', studentId)
        );

        const querySnapshot = await getDocs(q);
        return !querySnapshot.empty;
    } catch (error) {
        logger.error('Error checking review status', error);
        return false;
    }
}

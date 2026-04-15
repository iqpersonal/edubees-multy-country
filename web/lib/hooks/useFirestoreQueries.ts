import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { db } from '@/lib/firebase';
import { 
    collection, 
    getDocs, 
    query, 
    where, 
    doc, 
    getDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    orderBy,
    limit,
    Timestamp
} from 'firebase/firestore';

// Tutor Queries
export function useTutors() {
    return useQuery({
        queryKey: ['tutors'],
        queryFn: async () => {
            // Query both 'tutor' and 'teacher' roles for compatibility
            const q = query(collection(db, 'users'), where('role', 'in', ['tutor', 'teacher']));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        },
    });
}

export function useTutor(tutorId: string | undefined) {
    return useQuery({
        queryKey: ['tutor', tutorId],
        queryFn: async () => {
            if (!tutorId) throw new Error('Tutor ID required');
            const docRef = doc(db, 'users', tutorId);
            const docSnap = await getDoc(docRef);
            if (!docSnap.exists()) throw new Error('Tutor not found');
            return { id: docSnap.id, ...docSnap.data() };
        },
        enabled: !!tutorId,
    });
}

// Course Queries
export function useCourses() {
    return useQuery({
        queryKey: ['courses'],
        queryFn: async () => {
            const snapshot = await getDocs(collection(db, 'classes'));
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        },
    });
}

export function useCourse(courseId: string | undefined) {
    return useQuery({
        queryKey: ['course', courseId],
        queryFn: async () => {
            if (!courseId) throw new Error('Course ID required');
            const docRef = doc(db, 'classes', courseId);
            const docSnap = await getDoc(docRef);
            if (!docSnap.exists()) throw new Error('Course not found');
            return { id: docSnap.id, ...docSnap.data() };
        },
        enabled: !!courseId,
    });
}

// Booking Queries
export function useUserBookings(userId: string | undefined) {
    return useQuery({
        queryKey: ['bookings', userId],
        queryFn: async () => {
            if (!userId) throw new Error('User ID required');
            const q = query(
                collection(db, 'bookings'),
                where('studentId', '==', userId),
                orderBy('scheduledAt', 'desc')
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        },
        enabled: !!userId,
    });
}

// Booking Mutations
export function useCreateBooking() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (bookingData: any) => {
            const docRef = await addDoc(collection(db, 'bookings'), {
                ...bookingData,
                createdAt: Timestamp.now(),
            });
            return docRef.id;
        },
        onSuccess: (_, variables) => {
            // Invalidate relevant queries
            queryClient.invalidateQueries({ queryKey: ['bookings', variables.studentId] });
        },
    });
}

export function useUpdateBooking() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ bookingId, updates }: { bookingId: string; updates: any }) => {
            const docRef = doc(db, 'bookings', bookingId);
            await updateDoc(docRef, updates);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['bookings'] });
        },
    });
}

export function useCancelBooking() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (bookingId: string) => {
            const docRef = doc(db, 'bookings', bookingId);
            await updateDoc(docRef, { status: 'cancelled' });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['bookings'] });
        },
    });
}

// Enrollment Mutations
export function useEnrollCourse() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (enrollmentData: any) => {
            const docRef = await addDoc(collection(db, 'enrollments'), {
                ...enrollmentData,
                enrolledAt: Timestamp.now(),
                status: 'active',
            });
            return docRef.id;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['courses'] });
        },
    });
}

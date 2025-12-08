'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';

interface Booking {
    id: string;
    tutorId: string;
    studentId: string;
    slotId: string;
    status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
    scheduledAt: Timestamp;
    createdAt: Timestamp;
}

export function useRealtimeBookings() {
    const [user] = useAuthState(auth);
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        if (!user) {
            setBookings([]);
            setLoading(false);
            return;
        }

        setLoading(true);

        // Query bookings where user is either student or tutor
        const q = query(
            collection(db, 'bookings'),
            where('studentId', '==', user.uid)
        );

        // Set up real-time listener
        const unsubscribe = onSnapshot(
            q,
            (snapshot) => {
                const bookingsData = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                })) as Booking[];
                
                setBookings(bookingsData);
                setLoading(false);
                setError(null);
            },
            (err) => {
                if (process.env.NODE_ENV === 'development') {
                    console.error('Error listening to bookings:', err);
                }
                setError(err as Error);
                setLoading(false);
            }
        );

        // Cleanup listener on unmount
        return () => unsubscribe();
    }, [user]);

    return { bookings, loading, error };
}

export function useRealtimeCourses() {
    const [courses, setCourses] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        const q = query(collection(db, 'courses'));

        const unsubscribe = onSnapshot(
            q,
            (snapshot) => {
                const coursesData = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
                
                setCourses(coursesData);
                setLoading(false);
                setError(null);
            },
            (err) => {
                if (process.env.NODE_ENV === 'development') {
                    console.error('Error listening to courses:', err);
                }
                setError(err as Error);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, []);

    return { courses, loading, error };
}

export function useRealtimeTutors() {
    const [tutors, setTutors] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        const q = query(
            collection(db, 'users'),
            where('role', '==', 'tutor')
        );

        const unsubscribe = onSnapshot(
            q,
            (snapshot) => {
                const tutorsData = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
                
                setTutors(tutorsData);
                setLoading(false);
                setError(null);
            },
            (err) => {
                if (process.env.NODE_ENV === 'development') {
                    console.error('Error listening to tutors:', err);
                }
                setError(err as Error);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, []);

    return { tutors, loading, error };
}

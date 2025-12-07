import { firebaseAdmin } from '../config/firebase';
import { User } from '../models/user';
import { Tutor } from '../models/tutor';

export class BookingService {
    async bookClass(studentId: string, tutorId: string, slotId: string): Promise<string> {
        const db = firebaseAdmin.firestore();

        return await db.runTransaction(async (transaction) => {
            // 1. Get Student & Tutor Data
            const studentRef = db.collection('users').doc(studentId);
            const tutorRef = db.collection('users').doc(tutorId);
            const slotRef = tutorRef.collection('availability').doc(slotId);

            const studentDoc = await transaction.get(studentRef);
            const tutorDoc = await transaction.get(tutorRef);
            const slotDoc = await transaction.get(slotRef);

            if (!studentDoc.exists || !tutorDoc.exists || !slotDoc.exists) {
                throw new Error('Invalid student, tutor, or slot');
            }

            const student = studentDoc.data() as User;
            const tutor = tutorDoc.data() as Tutor;
            const slot = slotDoc.data();

            if (slot?.isBooked) {
                throw new Error('Slot already booked');
            }

            // 2. Check Balance & Currency
            const classPrice = tutor.hourlyRate;
            const currency = tutor.currency || 'SAR'; // Default to SAR

            if (student.walletBalance < classPrice) {
                throw new Error('Insufficient funds');
            }

            // 3. Create Booking
            const bookingRef = db.collection('bookings').doc();
            const booking = {
                id: bookingRef.id,
                studentId,
                tutorId,
                slotId,
                startTime: slot?.startTime,
                endTime: slot?.endTime,
                status: 'confirmed',
                price: classPrice,
                currency: currency,
                createdAt: new Date().toISOString(),
                meetingLink: this._generateMeetingLink(bookingRef.id)
            };

            // 4. Update State
            transaction.update(studentRef, { walletBalance: student.walletBalance - classPrice });
            transaction.update(slotRef, { isBooked: true, bookedBy: studentId, bookingId: bookingRef.id });
            transaction.set(bookingRef, booking);

            return booking.id;
        });
    }

    async cancelBooking(bookingId: string, userId: string): Promise<void> {
        const db = firebaseAdmin.firestore();

        await db.runTransaction(async (transaction) => {
            const bookingRef = db.collection('bookings').doc(bookingId);
            const bookingDoc = await transaction.get(bookingRef);

            if (!bookingDoc.exists) throw new Error('Booking not found');

            const booking = bookingDoc.data();
            if (booking?.studentId !== userId && booking?.tutorId !== userId) {
                throw new Error('Unauthorized');
            }

            if (booking?.status === 'cancelled') throw new Error('Already cancelled');

            // Refund Policy: Full refund if > 24 hours before start time
            const startTime = new Date(booking?.startTime);
            const now = new Date();
            const hoursUntilClass = (startTime.getTime() - now.getTime()) / (1000 * 60 * 60);

            const shouldRefund = hoursUntilClass > 24;

            if (shouldRefund) {
                const studentRef = db.collection('users').doc(booking?.studentId);
                const studentDoc = await transaction.get(studentRef);
                const currentBalance = studentDoc.data()?.walletBalance || 0;
                transaction.update(studentRef, { walletBalance: currentBalance + booking?.price });
            }

            // Free up the slot
            const slotRef = db.collection('users').doc(booking?.tutorId).collection('availability').doc(booking?.slotId);
            transaction.update(slotRef, { isBooked: false, bookedBy: null, bookingId: null });

            transaction.update(bookingRef, {
                status: 'cancelled',
                refunded: shouldRefund,
                cancelledBy: userId,
                cancelledAt: now.toISOString()
            });
        });
    }

    async getTutorAvailability(tutorId: string, startDate: string, endDate: string): Promise<any[]> {
        const db = firebaseAdmin.firestore();
        const snapshot = await db.collection('users').doc(tutorId).collection('availability')
            .where('startTime', '>=', startDate)
            .where('startTime', '<=', endDate)
            .where('isBooked', '==', false)
            .get();

        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    private _generateMeetingLink(bookingId: string): string {
        // Placeholder for Agora/Zoom integration
        return `https://meet.talimi.app/${bookingId}`;
    }
}

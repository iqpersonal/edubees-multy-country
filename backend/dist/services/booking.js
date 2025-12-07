"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BookingService = void 0;
const firebase_1 = require("../config/firebase");
class BookingService {
    bookClass(studentId, tutorId, slotId) {
        return __awaiter(this, void 0, void 0, function* () {
            const db = firebase_1.firebaseAdmin.firestore();
            return yield db.runTransaction((transaction) => __awaiter(this, void 0, void 0, function* () {
                // 1. Get Student & Tutor Data
                const studentRef = db.collection('users').doc(studentId);
                const tutorRef = db.collection('users').doc(tutorId);
                const slotRef = tutorRef.collection('availability').doc(slotId);
                const studentDoc = yield transaction.get(studentRef);
                const tutorDoc = yield transaction.get(tutorRef);
                const slotDoc = yield transaction.get(slotRef);
                if (!studentDoc.exists || !tutorDoc.exists || !slotDoc.exists) {
                    throw new Error('Invalid student, tutor, or slot');
                }
                const student = studentDoc.data();
                const tutor = tutorDoc.data();
                const slot = slotDoc.data();
                if (slot === null || slot === void 0 ? void 0 : slot.isBooked) {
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
                    startTime: slot === null || slot === void 0 ? void 0 : slot.startTime,
                    endTime: slot === null || slot === void 0 ? void 0 : slot.endTime,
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
            }));
        });
    }
    cancelBooking(bookingId, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            const db = firebase_1.firebaseAdmin.firestore();
            yield db.runTransaction((transaction) => __awaiter(this, void 0, void 0, function* () {
                var _a;
                const bookingRef = db.collection('bookings').doc(bookingId);
                const bookingDoc = yield transaction.get(bookingRef);
                if (!bookingDoc.exists)
                    throw new Error('Booking not found');
                const booking = bookingDoc.data();
                if ((booking === null || booking === void 0 ? void 0 : booking.studentId) !== userId && (booking === null || booking === void 0 ? void 0 : booking.tutorId) !== userId) {
                    throw new Error('Unauthorized');
                }
                if ((booking === null || booking === void 0 ? void 0 : booking.status) === 'cancelled')
                    throw new Error('Already cancelled');
                // Refund Policy: Full refund if > 24 hours before start time
                const startTime = new Date(booking === null || booking === void 0 ? void 0 : booking.startTime);
                const now = new Date();
                const hoursUntilClass = (startTime.getTime() - now.getTime()) / (1000 * 60 * 60);
                const shouldRefund = hoursUntilClass > 24;
                if (shouldRefund) {
                    const studentRef = db.collection('users').doc(booking === null || booking === void 0 ? void 0 : booking.studentId);
                    const studentDoc = yield transaction.get(studentRef);
                    const currentBalance = ((_a = studentDoc.data()) === null || _a === void 0 ? void 0 : _a.walletBalance) || 0;
                    transaction.update(studentRef, { walletBalance: currentBalance + (booking === null || booking === void 0 ? void 0 : booking.price) });
                }
                // Free up the slot
                const slotRef = db.collection('users').doc(booking === null || booking === void 0 ? void 0 : booking.tutorId).collection('availability').doc(booking === null || booking === void 0 ? void 0 : booking.slotId);
                transaction.update(slotRef, { isBooked: false, bookedBy: null, bookingId: null });
                transaction.update(bookingRef, {
                    status: 'cancelled',
                    refunded: shouldRefund,
                    cancelledBy: userId,
                    cancelledAt: now.toISOString()
                });
            }));
        });
    }
    getTutorAvailability(tutorId, startDate, endDate) {
        return __awaiter(this, void 0, void 0, function* () {
            const db = firebase_1.firebaseAdmin.firestore();
            const snapshot = yield db.collection('users').doc(tutorId).collection('availability')
                .where('startTime', '>=', startDate)
                .where('startTime', '<=', endDate)
                .where('isBooked', '==', false)
                .get();
            return snapshot.docs.map(doc => (Object.assign({ id: doc.id }, doc.data())));
        });
    }
    _generateMeetingLink(bookingId) {
        // Placeholder for Agora/Zoom integration
        return `https://meet.talimi.app/${bookingId}`;
    }
}
exports.BookingService = BookingService;

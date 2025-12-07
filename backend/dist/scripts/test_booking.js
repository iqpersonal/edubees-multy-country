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
const booking_1 = require("../services/booking");
const firebase_1 = require("../config/firebase");
const bookingService = new booking_1.BookingService();
function testBookingFlow() {
    return __awaiter(this, void 0, void 0, function* () {
        var _a, _b, _c;
        console.log('--- Starting Booking System Test ---');
        try {
            const db = firebase_1.firebaseAdmin.firestore();
            // Setup Test Data
            const studentRef = yield db.collection('users').add({
                role: 'student',
                walletBalance: 500,
                phoneNumber: '+1234567890'
            });
            const studentId = studentRef.id;
            const tutorRef = yield db.collection('users').add({
                role: 'tutor',
                hourlyRate: 100,
                currency: 'SAR',
                phoneNumber: '+0987654321'
            });
            const tutorId = tutorRef.id;
            const slotRef = yield tutorRef.collection('availability').add({
                startTime: '2025-01-01T10:00:00Z',
                endTime: '2025-01-01T11:00:00Z',
                isBooked: false
            });
            const slotId = slotRef.id;
            console.log(`Created Test Users: Student(${studentId}), Tutor(${tutorId}), Slot(${slotId})`);
            // 1. Success Case: Book a Class
            console.log('\n[Test 1] Attempting to book class...');
            const bookingId = yield bookingService.bookClass(studentId, tutorId, slotId);
            console.log('✅ Booking Created:', bookingId);
            // Verify Balance Deduction
            const updatedStudent = yield studentRef.get();
            const balance = (_a = updatedStudent.data()) === null || _a === void 0 ? void 0 : _a.walletBalance;
            if (balance !== 400)
                throw new Error(`Expected balance 400, got ${balance}`);
            console.log('✅ Balance Deducted correctly ($400)');
            // 2. Failure Case: Double Booking
            console.log('\n[Test 2] Attempting double booking (should fail)...');
            try {
                yield bookingService.bookClass(studentId, tutorId, slotId);
                console.error('❌ Error: Double booking should have failed!');
            }
            catch (e) {
                console.log('✅ Double booking failed as expected:', e.message);
            }
            // 3. Cancellation Case
            console.log('\n[Test 3] Cancelling booking...');
            yield bookingService.cancelBooking(bookingId, studentId);
            const validRes = yield db.collection('bookings').doc(bookingId).get();
            if (((_b = validRes.data()) === null || _b === void 0 ? void 0 : _b.status) !== 'cancelled')
                throw new Error('Booking status not cancelled');
            console.log('✅ Booking Cancelled');
            const refundedStudent = yield studentRef.get();
            if (((_c = refundedStudent.data()) === null || _c === void 0 ? void 0 : _c.walletBalance) !== 500)
                throw new Error('Refund failed');
            console.log('✅ Refund processed successfully ($500)');
            console.log('\n🎉 ALL TESTS PASSED');
        }
        catch (e) {
            console.error('\n❌ TEST FAILED:', e);
        }
        finally {
            process.exit();
        }
    });
}
testBookingFlow();

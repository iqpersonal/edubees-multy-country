
import { BookingService } from '../services/booking';
import { firebaseAdmin } from '../config/firebase';

const bookingService = new BookingService();

async function testBookingFlow() {
    console.log('--- Starting Booking System Test ---');

    try {
        const db = firebaseAdmin.firestore();

        // Setup Test Data
        const studentRef = await db.collection('users').add({
            role: 'student',
            walletBalance: 500,
            phoneNumber: '+1234567890'
        });
        const studentId = studentRef.id;

        const tutorRef = await db.collection('users').add({
            role: 'tutor',
            hourlyRate: 100,
            currency: 'SAR',
            phoneNumber: '+0987654321'
        });
        const tutorId = tutorRef.id;

        const slotRef = await tutorRef.collection('availability').add({
            startTime: '2025-01-01T10:00:00Z',
            endTime: '2025-01-01T11:00:00Z',
            isBooked: false
        });
        const slotId = slotRef.id;

        console.log(`Created Test Users: Student(${studentId}), Tutor(${tutorId}), Slot(${slotId})`);

        // 1. Success Case: Book a Class
        console.log('\n[Test 1] Attempting to book class...');
        const bookingId = await bookingService.bookClass(studentId, tutorId, slotId);
        console.log('✅ Booking Created:', bookingId);

        // Verify Balance Deduction
        const updatedStudent = await studentRef.get();
        const balance = updatedStudent.data()?.walletBalance;
        if (balance !== 400) throw new Error(`Expected balance 400, got ${balance}`);
        console.log('✅ Balance Deducted correctly ($400)');

        // 2. Failure Case: Double Booking
        console.log('\n[Test 2] Attempting double booking (should fail)...');
        try {
            await bookingService.bookClass(studentId, tutorId, slotId);
            console.error('❌ Error: Double booking should have failed!');
        } catch (e: any) {
            console.log('✅ Double booking failed as expected:', e.message);
        }

        // 3. Cancellation Case
        console.log('\n[Test 3] Cancelling booking...');
        await bookingService.cancelBooking(bookingId, studentId);

        const validRes = await db.collection('bookings').doc(bookingId).get();
        if (validRes.data()?.status !== 'cancelled') throw new Error('Booking status not cancelled');
        console.log('✅ Booking Cancelled');

        const refundedStudent = await studentRef.get();
        if (refundedStudent.data()?.walletBalance !== 500) throw new Error('Refund failed');
        console.log('✅ Refund processed successfully ($500)');

        console.log('\n🎉 ALL TESTS PASSED');

    } catch (e) {
        console.error('\n❌ TEST FAILED:', e);
    } finally {
        process.exit();
    }
}

testBookingFlow();

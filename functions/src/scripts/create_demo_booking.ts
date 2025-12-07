
import { firebaseAdmin } from '../config/firebase';

async function createDemoBooking() {
    const db = firebaseAdmin.firestore();
    const demoBooking = {
        tutorId: "tutor_001",
        studentId: "demo_student",
        subject: "Math",
        status: "confirmed",
        scheduledAt: new Date().toISOString(),
        duration: 60,
        price: 150
    };

    try {
        await db.collection('bookings').doc('demo_booking_Dr._Sarah_Othman').set(demoBooking);
        console.log("Successfully created demo_booking_Dr._Sarah_Othman");
    } catch (error) {
        console.error("Error creating demo booking:", error);
    }
}

createDemoBooking().then(() => process.exit(0));

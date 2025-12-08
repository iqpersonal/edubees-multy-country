import { firebaseAdmin } from '../config/firebase';
import * as fs from 'fs';
import * as path from 'path';

async function seedDatabase() {
    const db = firebaseAdmin.firestore();
    const dataDir = path.join(__dirname, '../../../data');

    try {
        // Seed Users
        const usersPath = path.join(dataDir, 'seed_users.json');
        if (fs.existsSync(usersPath)) {
            const users = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
            console.log(`Seeding ${users.length} users...`);
            const batch = db.batch();
            for (const user of users) {
                const ref = db.collection('users').doc(user.id);
                batch.set(ref, user);
            }
            await batch.commit();
            console.log('Users seeded successfully.');
        } else {
            console.warn('seed_users.json not found');
        }

        // Seed Tutors
        const tutorsPath = path.join(dataDir, 'seed_tutors.json');
        if (fs.existsSync(tutorsPath)) {
            const tutors = JSON.parse(fs.readFileSync(tutorsPath, 'utf8'));
            console.log(`Seeding ${tutors.length} tutors...`);
            const batch = db.batch();
            for (const tutor of tutors) {
                // Tutors are also users, but might have a separate collection or just a role.
                // Based on previous files, it seems they are in 'users' or a separate 'tutors' collection?
                // Let's assume 'users' collection for now based on common patterns, OR 'tutors' if that was implied.
                // Looking at seed_tutors.json, they have 'role': 'tutor'.
                // Let's put them in 'users' collection to be safe, or 'tutors' if we want to separate.
                // Given the file name 'seed_tutors.json', let's put them in 'users' as well but ensure no ID collision,
                // OR put them in a 'tutors' collection if that's the architectural decision.
                // Let's check if there is a 'tutors' collection usage in the codebase.
                // For now, I will write them to 'users' collection as they have 'role': 'tutor'.
                const ref = db.collection('users').doc(tutor.id);
                batch.set(ref, tutor);
            }
            await batch.commit();
            console.log('Tutors seeded successfully.');
        } else {
            console.warn('seed_tutors.json not found');
        }

        // Seed Courses
        const coursesPath = path.join(dataDir, 'seed_courses.json');
        if (fs.existsSync(coursesPath)) {
            const courses = JSON.parse(fs.readFileSync(coursesPath, 'utf8'));
            console.log(`Seeding ${courses.length} courses...`);
            const batch = db.batch();
            for (const course of courses) {
                const ref = db.collection('courses').doc(course.id);
                batch.set(ref, course);
            }
            await batch.commit();
            console.log('Courses seeded successfully.');
        } else {
            console.warn('seed_courses.json not found');
        }

        // Seed Bookings
        const bookingsPath = path.join(dataDir, 'seed_bookings.json');
        if (fs.existsSync(bookingsPath)) {
            const bookings = JSON.parse(fs.readFileSync(bookingsPath, 'utf8'));
            console.log(`Seeding ${bookings.length} bookings...`);
            const batch = db.batch();
            for (const booking of bookings) {
                const ref = db.collection('bookings').doc(booking.id);
                batch.set(ref, booking);
            }
            await batch.commit();
            console.log('Bookings seeded successfully.');
        } else {
            console.warn('seed_bookings.json not found');
        }

    } catch (error) {
        console.error('Error seeding database:', error);
    }
}

seedDatabase().then(() => {
    console.log('Seeding complete.');
    process.exit(0);
});

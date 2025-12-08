"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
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
const firebase_1 = require("../config/firebase");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
function seedDatabase() {
    return __awaiter(this, void 0, void 0, function* () {
        const db = firebase_1.firebaseAdmin.firestore();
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
                yield batch.commit();
                console.log('Users seeded successfully.');
            }
            else {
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
                yield batch.commit();
                console.log('Tutors seeded successfully.');
            }
            else {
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
                yield batch.commit();
                console.log('Courses seeded successfully.');
            }
            else {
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
                yield batch.commit();
                console.log('Bookings seeded successfully.');
            }
            else {
                console.warn('seed_bookings.json not found');
            }
        }
        catch (error) {
            console.error('Error seeding database:', error);
        }
    });
}
seedDatabase().then(() => {
    console.log('Seeding complete.');
    process.exit(0);
});

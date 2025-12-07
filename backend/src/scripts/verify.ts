import * as admin from 'firebase-admin';
import * as path from 'path';

// Initialize with the same credentials
const serviceAccountPath = path.resolve(__dirname, '../../serviceAccountKey.json');
const serviceAccount = require(serviceAccountPath);

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function verify() {
    console.log('Verifying database content...');

    const collections = ['users', 'tutors', 'courses', 'bookings'];

    for (const colName of collections) {
        const snapshot = await db.collection(colName).get();
        console.log(`Collection '${colName}': ${snapshot.size} documents found.`);
        if (!snapshot.empty) {
            console.log(` - Sample ID: ${snapshot.docs[0].id}`);
        }
    }
}

verify().catch(console.error);

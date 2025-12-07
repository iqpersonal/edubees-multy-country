
import * as admin from 'firebase-admin';
import * as path from 'path';

// Check for service account
const serviceAccountPath = path.resolve(__dirname, '../../serviceAccountKey.json');
const serviceAccount = require(serviceAccountPath);

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
const auth = admin.auth();

async function deleteCollection(collectionPath: string, batchSize: number) {
    const collectionRef = db.collection(collectionPath);
    const query = collectionRef.orderBy('__name__').limit(batchSize);

    return new Promise((resolve, reject) => {
        deleteQueryBatch(db, query, resolve).catch(reject);
    });
}

async function deleteQueryBatch(db: FirebaseFirestore.Firestore, query: FirebaseFirestore.Query, resolve: (value?: unknown) => void) {
    const snapshot = await query.get();

    const batchSize = snapshot.size;
    if (batchSize === 0) {
        resolve();
        return;
    }

    const batch = db.batch();
    snapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
    });
    await batch.commit();

    process.nextTick(() => {
        deleteQueryBatch(db, query, resolve);
    });
}

async function main() {
    console.log('Starting System Reset...');

    try {
        // 1. Delete all users from Auth
        console.log('Deleting all users from Auth...');
        const listUsersResult = await auth.listUsers(1000);
        const uids = listUsersResult.users.map(user => user.uid);
        if (uids.length > 0) {
            await auth.deleteUsers(uids);
            console.log(`Deleted ${uids.length} users.`);
        }

        // 2. Wipe Firestore Collections
        console.log('Wiping Firestore Collections...');
        const collections = ['users', 'bookings', 'classes', 'availability'];
        for (const col of collections) {
            console.log(`Deleting collection: ${col}`);
            await deleteCollection(col, 50);
        }

        // 3. Create the specific user
        console.log('Creating user: iqpersonal@gmail.com');
        const userRecord = await auth.createUser({
            email: 'iqpersonal@gmail.com',
            password: '1122334455', // User provided password
            displayName: 'Iqbal Personal',
        });

        // 4. Create User Document in Firestore
        console.log('Creating user document in Firestore...');
        await db.collection('users').doc(userRecord.uid).set({
            uid: userRecord.uid,
            email: 'iqpersonal@gmail.com',
            displayName: 'Iqbal Personal',
            role: 'student', // Default to student
            createdAt: new Date().toISOString()
        });

        console.log('System Reset Complete. New user created.');
        console.log(`UID: ${userRecord.uid}`);

    } catch (error) {
        console.error('Error during reset:', error);
    }
}

main();

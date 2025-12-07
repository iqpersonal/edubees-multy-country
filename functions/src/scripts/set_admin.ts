
import * as admin from 'firebase-admin';

// Initialize Firebase Admin
const serviceAccount = require('../../serviceAccountKey.json');

if (admin.apps.length === 0) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();
const auth = admin.auth();

async function setAdminByEmail(email: string) {
    try {
        const user = await auth.getUserByEmail(email);
        console.log(`Found user ${email} with UID: ${user.uid}`);

        await db.collection('users').doc(user.uid).update({
            role: 'school-admin'
        });
        console.log(`Successfully promoted user ${email} (UID: ${user.uid}) to school-admin.`);
    } catch (error) {
        console.error('Error promoting user:', error);
    }
}

// Run for iqpersonal@gmail.com
setAdminByEmail('iqpersonal@gmail.com');

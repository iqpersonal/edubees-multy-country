import * as admin from 'firebase-admin';

// In Cloud Functions, use default credentials (auto-detected).
// Only use service account key file for local development.
if (!admin.apps.length) {
    if (process.env.FUNCTIONS_EMULATOR === 'true' || process.env.NODE_ENV === 'development') {
        try {
            const serviceAccount = require('../../serviceAccountKey.json');
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
            });
        } catch (e) {
            // Fallback to default credentials even in dev
            admin.initializeApp();
        }
    } else {
        admin.initializeApp();
    }
}

export const firebaseAdmin = admin;

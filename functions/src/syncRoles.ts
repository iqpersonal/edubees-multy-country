import { onDocumentWritten } from "firebase-functions/v2/firestore";
import * as admin from "firebase-admin";

/**
 * When a user document's role field changes in Firestore,
 * automatically sync it to Firebase Auth custom claims.
 * This keeps Firestore rules (request.auth.token.role) in sync.
 */
export const syncRoleToClaims = onDocumentWritten("users/{uid}", async (event) => {
    const uid = event.params.uid;
    const afterData = event.data?.after?.data();
    const beforeData = event.data?.before?.data();

    // Only proceed if role actually changed
    const newRole = afterData?.role;
    const oldRole = beforeData?.role;

    if (!newRole || newRole === oldRole) {
        return;
    }

    const validRoles = ['super-admin', 'admin', 'creator', 'teacher', 'tutor', 'student'];
    if (!validRoles.includes(newRole)) {
        console.warn('Invalid role "' + newRole + '" for user ' + uid + '. Skipping.');
        return;
    }

    // Normalize: 'tutor' -> 'teacher' for backward compat; 'creator' stays as 'creator'
    let claimRole = newRole;
    if (newRole === 'tutor') {
        claimRole = 'teacher';
    }

    try {
        await admin.auth().setCustomUserClaims(uid, { role: claimRole });
    } catch (error) {
        console.error('Failed to sync claims for ' + uid + ':', error);
    }
});
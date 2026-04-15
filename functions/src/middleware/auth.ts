import { Request, Response, NextFunction } from 'express';
import { firebaseAdmin } from '../config/firebase';

export interface AuthRequest extends Request {
    user?: {
        userId: string;
        role?: string;
        email?: string;
        phone_number?: string;
    };
}

export const authMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Unauthorized: No token provided' });
        return;
    }

    const token = authHeader.split('Bearer ')[1];

    try {
        const decodedToken = await firebaseAdmin.auth().verifyIdToken(token);

        // Prefer role from custom claims (secure, server-set only).
        // Fall back to Firestore lookup only if claims not yet synced.
        let role = decodedToken.role as string | undefined;
        if (!role) {
            const userDoc = await firebaseAdmin.firestore().collection('users').doc(decodedToken.uid).get();
            role = userDoc.data()?.role || 'student';
        }

        req.user = {
            userId: decodedToken.uid,
            email: decodedToken.email,
            phone_number: decodedToken.phone_number,
            role
        };

        next();
    } catch (error) {
        console.error('Error verifying auth token:', error);
        res.status(403).json({ error: 'Unauthorized: Invalid token' });
        return;
    }
};

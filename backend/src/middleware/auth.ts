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
        return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const token = authHeader.split('Bearer ')[1];

    try {
        const decodedToken = await firebaseAdmin.auth().verifyIdToken(token);

        // In a real app, you might look up the user in Firestore to get their role
        // For now, we'll try to get it from custom claims or default to 'student'
        // or fetch it from the 'users' collection if needed.

        // Let's fetch the user role from Firestore to be consistent with our seed data
        const userDoc = await firebaseAdmin.firestore().collection('users').doc(decodedToken.uid).get();
        const userData = userDoc.data();

        req.user = {
            userId: decodedToken.uid,
            email: decodedToken.email,
            phone_number: decodedToken.phone_number,
            role: userData?.role || 'student' // Default to student if not found
        };

        next();
    } catch (error: any) {
        console.error('Error verifying auth token:', error.message);
        return res.status(403).json({ error: 'Unauthorized: Invalid token' });
    }
};

const ROLE_HIERARCHY = {
    'student': 0,
    'teacher': 1,
    'admin': 2,
    'super-admin': 3,
};

/** Require minimum role level */
export const requireRole = (minRole: string) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        const userLevel = ROLE_HIERARCHY[req.user?.role as keyof typeof ROLE_HIERARCHY] ?? 0;
        const requiredLevel = ROLE_HIERARCHY[minRole as keyof typeof ROLE_HIERARCHY] ?? 99;

        if (userLevel < requiredLevel) {
            return res.status(403).json({ error: 'Forbidden: Insufficient permissions' });
        }
        next();
    };
};

/** Convenience: require admin or super-admin */
export const requireAdmin = requireRole('admin');

"use strict";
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
exports.authMiddleware = void 0;
const firebase_1 = require("../config/firebase");
const authMiddleware = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }
    const token = authHeader.split('Bearer ')[1];
    try {
        const decodedToken = yield firebase_1.firebaseAdmin.auth().verifyIdToken(token);
        // In a real app, you might look up the user in Firestore to get their role
        // For now, we'll try to get it from custom claims or default to 'student'
        // or fetch it from the 'users' collection if needed.
        // Let's fetch the user role from Firestore to be consistent with our seed data
        const userDoc = yield firebase_1.firebaseAdmin.firestore().collection('users').doc(decodedToken.uid).get();
        const userData = userDoc.data();
        req.user = {
            userId: decodedToken.uid,
            email: decodedToken.email,
            phone_number: decodedToken.phone_number,
            role: (userData === null || userData === void 0 ? void 0 : userData.role) || 'student' // Default to student if not found
        };
        next();
    }
    catch (error) {
        console.error('Error verifying auth token:', error.message);
        return res.status(403).json({ error: 'Unauthorized: Invalid token' });
    }
});
exports.authMiddleware = authMiddleware;

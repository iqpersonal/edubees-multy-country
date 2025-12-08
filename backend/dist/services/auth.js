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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const firebase_1 = require("../config/firebase");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const JWT_SECRET = process.env.JWT_SECRET || (() => {
    if (process.env.NODE_ENV === 'production') {
        throw new Error('JWT_SECRET must be set in production');
    }
    return 'dev-secret-only-for-development';
})();
const REFRESH_SECRET = process.env.REFRESH_SECRET || (() => {
    if (process.env.NODE_ENV === 'production') {
        throw new Error('REFRESH_SECRET must be set in production');
    }
    return 'dev-refresh-secret-only-for-development';
})();
class AuthService {
    /**
     * Verifies OTP and logs the user in.
     * In a real implementation, this would verify the OTP against an SMS provider (e.g., Twilio, Firebase Auth).
     */
    loginWithOtp(phoneNumber, otp) {
        return __awaiter(this, void 0, void 0, function* () {
            // 1. Verify OTP (Mock logic)
            if (otp !== '123456') { // Dev backdoor
                // Call SMS provider verification here
                throw new Error('Invalid OTP');
            }
            // 2. Find or Create User
            const userRef = firebase_1.firebaseAdmin.firestore().collection('users').where('phoneNumber', '==', phoneNumber).limit(1);
            const snapshot = yield userRef.get();
            let user;
            let userId;
            if (snapshot.empty) {
                // Register new user
                const newUserRef = firebase_1.firebaseAdmin.firestore().collection('users').doc();
                userId = newUserRef.id;
                user = {
                    id: userId,
                    phoneNumber,
                    role: 'student', // Default role
                    createdAt: new Date().toISOString(),
                    walletBalance: 0,
                    isVerified: false
                };
                yield newUserRef.set(user);
            }
            else {
                const doc = snapshot.docs[0];
                userId = doc.id;
                user = doc.data();
            }
            // 3. Generate Tokens
            const accessToken = this.generateAccessToken(userId, user.role);
            const refreshToken = this.generateRefreshToken(userId);
            // 4. Save Refresh Token (hashed in production)
            yield firebase_1.firebaseAdmin.firestore().collection('user_secrets').doc(userId).set({ refreshToken }, { merge: true });
            return { accessToken, refreshToken, user };
        });
    }
    refreshToken(token) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            try {
                const decoded = jsonwebtoken_1.default.verify(token, REFRESH_SECRET);
                const userId = decoded.userId;
                // Verify against DB
                const secretsDoc = yield firebase_1.firebaseAdmin.firestore().collection('user_secrets').doc(userId).get();
                if (!secretsDoc.exists || ((_a = secretsDoc.data()) === null || _a === void 0 ? void 0 : _a.refreshToken) !== token) {
                    throw new Error('Invalid refresh token');
                }
                const userDoc = yield firebase_1.firebaseAdmin.firestore().collection('users').doc(userId).get();
                const user = userDoc.data();
                return { accessToken: this.generateAccessToken(userId, user.role) };
            }
            catch (error) {
                throw new Error('Token refresh failed');
            }
        });
    }
    generateAccessToken(userId, role) {
        return jsonwebtoken_1.default.sign({ userId, role }, JWT_SECRET, { expiresIn: '15m' });
    }
    generateRefreshToken(userId) {
        return jsonwebtoken_1.default.sign({ userId }, REFRESH_SECRET, { expiresIn: '7d' });
    }
}
exports.AuthService = AuthService;

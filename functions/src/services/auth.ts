import { firebaseAdmin } from '../config/firebase';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { User } from '../models/user';

const JWT_SECRET = process.env.JWT_SECRET as string;
if (!JWT_SECRET) throw new Error('JWT_SECRET environment variable is required');
const REFRESH_SECRET = process.env.REFRESH_SECRET as string;
if (!REFRESH_SECRET) throw new Error('REFRESH_SECRET environment variable is required');

export class AuthService {
  /**
   * Verifies OTP and logs the user in.
   * In a real implementation, this would verify the OTP against an SMS provider (e.g., Twilio, Firebase Auth).
   */
  async loginWithOtp(phoneNumber: string, otp: string): Promise<{ accessToken: string; refreshToken: string; user: User }> {
    // 1. Verify OTP (Mock logic)
    // OTP verification
    const isDevMode = process.env.NODE_ENV === 'development';
    if (!isDevMode) {
      // TODO: Integrate real SMS OTP verification (Twilio / Firebase Phone Auth)
      throw new Error('OTP verification not configured for production');
    }
    if (isDevMode && otp !== '123456') {
      throw new Error('Invalid OTP');
    }

    // 2. Find or Create User
    const userRef = firebaseAdmin.firestore().collection('users').where('phoneNumber', '==', phoneNumber).limit(1);
    const snapshot = await userRef.get();

    let user: User;
    let userId: string;

    if (snapshot.empty) {
      // Register new user
      const newUserRef = firebaseAdmin.firestore().collection('users').doc();
      userId = newUserRef.id;
      user = {
        id: userId,
        phoneNumber,
        role: 'student', // Default role
        createdAt: new Date().toISOString(),
        walletBalance: 0,
        isVerified: false
      };
      await newUserRef.set(user);
    } else {
      const doc = snapshot.docs[0];
      userId = doc.id;
      user = doc.data() as User;
    }

    // 3. Generate Tokens
    const accessToken = this.generateAccessToken(userId, user.role);
    const refreshToken = this.generateRefreshToken(userId);

    // 4. Save Refresh Token (hashed)
    const hashedToken = this.hashToken(refreshToken);
    await firebaseAdmin.firestore().collection('user_secrets').doc(userId).set({ refreshToken: hashedToken }, { merge: true });

    return { accessToken, refreshToken, user };
  }

  async refreshToken(token: string): Promise<{ accessToken: string }> {
    try {
      const decoded: any = jwt.verify(token, REFRESH_SECRET);
      const userId = decoded.userId;

      // Verify against DB — hash the incoming token before comparing
      const hashedToken = this.hashToken(token);
      const secretsDoc = await firebaseAdmin.firestore().collection('user_secrets').doc(userId).get();
      if (!secretsDoc.exists || secretsDoc.data()?.refreshToken !== hashedToken) {
        throw new Error('Invalid refresh token');
      }

      const userDoc = await firebaseAdmin.firestore().collection('users').doc(userId).get();
      if (!userDoc.exists) {
        throw new Error('User not found');
      }
      const user = userDoc.data() as User;

      return { accessToken: this.generateAccessToken(userId, user.role) };
    } catch (error) {
      throw new Error('Token refresh failed');
    }
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private generateAccessToken(userId: string, role: string): string {
    return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: '15m' });
  }

  private generateRefreshToken(userId: string): string {
    return jwt.sign({ userId }, REFRESH_SECRET, { expiresIn: '7d' });
  }
}

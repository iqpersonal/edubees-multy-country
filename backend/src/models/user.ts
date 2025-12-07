export interface User {
    id: string;
    phoneNumber: string;
    role: 'student' | 'tutor' | 'admin';
    name?: string;
    email?: string;
    createdAt: string;
    walletBalance: number;
    isVerified?: boolean;
}

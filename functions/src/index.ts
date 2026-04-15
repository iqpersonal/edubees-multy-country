import { onRequest } from "firebase-functions/v2/https";
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import classRoutes from './routes/classRoutes';
import aiRoutes from './routes/aiRoutes';
import bookingRoutes from './routes/bookingRoutes';
import courseRoutes from './routes/courseRoutes';
import creatorRoutes from './routes/creatorRoutes';
import communityRoutes from './routes/communityRoutes';
import workshopRoutes from './routes/workshopRoutes';
import membershipRoutes from './routes/membershipRoutes';
import productRoutes from './routes/productRoutes';
import { syncRoleToClaims } from './syncRoles';

dotenv.config();

const app = express();

// Automatically allow cross-origin requests
app.use(cors({
    origin: process.env.NODE_ENV === 'production'
        ? [process.env.ALLOWED_ORIGIN_WEB_APP || '', process.env.ALLOWED_ORIGIN_FIREBASE_APP || '']
        : ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true
}));
app.use(express.json());

// Health check (no sensitive data)
app.get('/', (req, res) => {
    res.json({ status: 'ok', service: 'EduBees API' });
});

// Mount Routes
app.use('/classes', classRoutes);
app.use('/bookings', bookingRoutes);
app.use('/courses', courseRoutes);
app.use('/creator', creatorRoutes);
app.use('/community', communityRoutes);
app.use('/workshops', workshopRoutes);
app.use('/memberships', membershipRoutes);
app.use('/products', productRoutes);
app.use('/', aiRoutes);

// 404 handler (no internal details)
app.use((req, res) => {
    res.status(404).json({ error: 'Route Not Found' });
});

// Export the Express API as a Cloud Function
// Export the Firestore trigger so it deploys as a Cloud Function
export { syncRoleToClaims };

export const api = onRequest({secrets: ['AGORA_APP_ID','AGORA_APP_CERTIFICATE','JWT_SECRET','REFRESH_SECRET']}, app);
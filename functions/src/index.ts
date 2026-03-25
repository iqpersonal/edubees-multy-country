import { onRequest } from "firebase-functions/v2/https";
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import classRoutes from './routes/classRoutes';
import aiRoutes from './routes/aiRoutes';
import bookingRoutes from './routes/bookingRoutes';
import courseRoutes from './routes/courseRoutes';

dotenv.config();

const app = express();

// Automatically allow cross-origin requests
app.use(cors({
    origin: process.env.NODE_ENV === 'production'
        ? ['https://talimi.app', 'https://www.talimi.app']
        : ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true
}));
app.use(express.json());

// Debug Middleware
app.use((req, res, next) => {
    console.log(`[DEBUG] Incoming Request: ${req.method} ${req.path}`);
    console.log(`[DEBUG] Original URL: ${req.originalUrl}`);
    next();
});

// Root endpoint for debugging
app.get('/', (req, res) => {
    res.json({
        message: 'Talimi API Debug Mode',
        path: req.path,
        originalUrl: req.originalUrl,
        baseUrl: req.baseUrl,
        method: req.method,
        headers: req.headers
    });
});

app.get('/debug-path', (req, res) => {
    res.json({ path: req.path, originalUrl: req.originalUrl });
});

app.get('/bookings/debug', (req, res) => {
    res.json({ message: "Bookings root reachable" });
});

// Mount Routes
app.use('/classes', classRoutes);
app.use('/bookings', bookingRoutes);
app.use('/courses', courseRoutes);
app.use('/', aiRoutes);

// Catch-all for debugging 404s
app.use((req, res) => {
    res.status(404).json({
        error: 'Route Not Found',
        path: req.path,
        originalUrl: req.originalUrl,
        method: req.method
    });
});

// Export the Express API as a Cloud Function
export const api = onRequest({secrets: ['AGORA_APP_ID','AGORA_APP_CERTIFICATE','JWT_SECRET','REFRESH_SECRET']}, app);

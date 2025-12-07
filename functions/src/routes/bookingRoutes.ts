import express from 'express';
import { BookingController } from '../controllers/bookingController';
import { authMiddleware } from '../middleware/auth';

const router = express.Router();
const bookingController = new BookingController();

// GET /api/bookings/availability/:tutorId?startDate=X&endDate=Y
router.get('/availability/:tutorId', (req, res) => bookingController.getAvailability(req, res));

// POST /api/bookings/book
router.post('/book', authMiddleware as any, (req, res) => bookingController.bookClass(req, res));

export default router;

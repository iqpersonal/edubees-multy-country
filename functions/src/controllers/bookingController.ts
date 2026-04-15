import { Request, Response } from 'express';
import { BookingService } from '../services/booking';

const SAFE_BOOKING_ERRORS = [
    'Slot already booked',
    'Insufficient funds',
    'Invalid student, tutor, or slot',
    'Booking not found',
    'Already cancelled',
    'Unauthorized',
];

function getSafeErrorMessage(error: any): string {
    const msg = error?.message || '';
    if (SAFE_BOOKING_ERRORS.includes(msg)) return msg;
    return 'An error occurred processing your request';
}

export class BookingController {
    private bookingService: BookingService;

    constructor() {
        this.bookingService = new BookingService();
    }

    async getAvailability(req: Request, res: Response) {
        try {
            const { tutorId } = req.params;
            const { startDate, endDate } = req.query;

            if (!tutorId || typeof tutorId !== 'string' || tutorId.length > 128) {
                return res.status(400).json({ error: 'Invalid tutor ID' });
            }

            if (!startDate || !endDate || typeof startDate !== 'string' || typeof endDate !== 'string') {
                return res.status(400).json({ error: 'Missing required parameters: startDate, endDate' });
            }

            // Validate date format (ISO 8601)
            if (isNaN(Date.parse(startDate)) || isNaN(Date.parse(endDate))) {
                return res.status(400).json({ error: 'Invalid date format' });
            }

            const slots = await this.bookingService.getTutorAvailability(
                tutorId,
                startDate,
                endDate
            );

            return res.json(slots);
        } catch (error: any) {
            console.error('Error fetching availability:', error);
            return res.status(500).json({ error: 'Failed to fetch availability' });
        }
    }

    async bookClass(req: Request, res: Response) {
        try {
            const user = (req as any).user;
            if (!user || !user.userId) {
                return res.status(401).json({ error: 'User not authenticated' });
            }
            const userId = user.userId;

            const { tutorId, slotId } = req.body;

            if (!tutorId || typeof tutorId !== 'string' || tutorId.trim() === '' || tutorId.length > 128) {
                return res.status(400).json({ error: 'Invalid or missing tutorId' });
            }

            if (!slotId || typeof slotId !== 'string' || slotId.trim() === '' || slotId.length > 128) {
                return res.status(400).json({ error: 'Invalid or missing slotId' });
            }

            const bookingId = await this.bookingService.bookClass(userId, tutorId, slotId);

            return res.status(201).json({ bookingId, message: 'Class booked successfully' });
        } catch (error: any) {
            console.error('Error booking class:', error);
            return res.status(400).json({ error: getSafeErrorMessage(error) });
        }
    }
}

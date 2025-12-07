import { Request, Response } from 'express';
import { BookingService } from '../services/booking';

export class BookingController {
    private bookingService: BookingService;

    constructor() {
        this.bookingService = new BookingService();
    }

    async getAvailability(req: Request, res: Response) {
        try {
            const { tutorId } = req.params;
            const { startDate, endDate } = req.query;

            if (!tutorId || !startDate || !endDate) {
                return res.status(400).json({ error: 'Missing required parameters' });
            }

            const slots = await this.bookingService.getTutorAvailability(
                tutorId,
                startDate as string,
                endDate as string
            );

            return res.json(slots);
        } catch (error: any) {
            console.error('Error fetching availability:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    async bookClass(req: Request, res: Response) {
        try {
            // User ID from Auth Middleware
            const user = (req as any).user;
            if (!user || !user.userId) {
                console.error('[BookingController] User not authenticated or missing userId');
                return res.status(401).json({ error: 'User not authenticated' });
            }
            const userId = user.userId;

            const { tutorId, slotId } = req.body;

            console.log(`[BookingController] Attempting booking. User: ${userId}, Tutor: ${tutorId}, Slot: ${slotId}`);

            if (!tutorId || typeof tutorId !== 'string' || tutorId.trim() === '') {
                console.error('[BookingController] Invalid tutorId');
                return res.status(400).json({ error: 'Invalid or missing tutorId' });
            }

            if (!slotId || typeof slotId !== 'string' || slotId.trim() === '') {
                console.error('[BookingController] Invalid slotId');
                return res.status(400).json({ error: 'Invalid or missing slotId' });
            }

            const bookingId = await this.bookingService.bookClass(userId, tutorId, slotId);

            return res.status(201).json({ bookingId, message: 'Class booked successfully' });
        } catch (error: any) {
            console.error('Error booking class:', error);
            return res.status(400).json({ error: error.message });
        }
    }
}

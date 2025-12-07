import { Request, Response } from 'express';
import { firebaseAdmin } from '../config/firebase';

export class ClassController {
    /**
     * Generates a token for the student/tutor to join the Agora channel.
     */
    async joinClass(req: Request, res: Response) {
        const { bookingId } = req.params;
        const userId = (req as any).user.userId; // From Auth Middleware

        const db = firebaseAdmin.firestore();
        const bookingDoc = await db.collection('bookings').doc(bookingId).get();

        if (!bookingDoc.exists) {
            return res.status(404).json({ error: 'Booking not found' });
        }

        const booking = bookingDoc.data();

        // Verify user is participant
        if (booking?.studentId !== userId && booking?.tutorId !== userId) {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        // Generate Agora Token (Mock)
        // In production: use Agora SDK to generate RtcToken
        const agoraAppId = process.env.AGORA_APP_ID;
        const channelName = bookingId;
        const token = `mock-agora-token-${channelName}-${userId}`;

        return res.json({
            channelName,
            token,
            appId: agoraAppId,
            uid: userId // Using string or int UID depending on Agora config
        });
    }

    /**
     * Webhook or endpoint to save recording details after class ends.
     */
    async handleRecordingCallback(req: Request, res: Response) {
        const { channelName, fileUrl, duration } = req.body;

        // channelName is usually the bookingId in our logic
        const bookingId = channelName;

        await firebaseAdmin.firestore().collection('bookings').doc(bookingId).update({
            recordingUrl: fileUrl,
            recordingDuration: duration,
            status: 'completed'
        });

        return res.status(200).send('OK');
    }
}

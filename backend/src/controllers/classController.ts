import { Request, Response } from 'express';
import { firebaseAdmin } from '../config/firebase';
import { RtcTokenBuilder, RtcRole } from 'agora-token';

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

        const agoraAppId = process.env.AGORA_APP_ID;
        const agoraCertificate = process.env.AGORA_APP_CERTIFICATE;

        if (!agoraAppId || !agoraCertificate) {
            return res.status(500).json({ error: 'Agora credentials not configured' });
        }

        const channelName = bookingId;
        const role = booking?.tutorId === userId ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;
        const tokenExpireSeconds = 3600; // 1 hour
        const privilegeExpireSeconds = 3600;

        const token = RtcTokenBuilder.buildTokenWithUid(
            agoraAppId,
            agoraCertificate,
            channelName,
            0, // uid 0 = string user account mode
            role,
            tokenExpireSeconds,
            privilegeExpireSeconds
        );

        return res.json({
            channelName,
            token,
            appId: agoraAppId,
            uid: userId
        });
    }

    /**
     * Webhook endpoint to save recording details after class ends.
     * Should be called by Agora recording service with a shared secret.
     */
    async handleRecordingCallback(req: Request, res: Response) {
        // Verify callback secret
        const callbackSecret = req.headers['x-agora-callback-secret'];
        if (callbackSecret !== process.env.AGORA_CALLBACK_SECRET) {
            return res.status(401).json({ error: 'Unauthorized callback' });
        }

        const { channelName, fileUrl, duration } = req.body;

        if (!channelName || !fileUrl) {
            return res.status(400).json({ error: 'Missing required fields: channelName, fileUrl' });
        }

        const bookingId = channelName;

        await firebaseAdmin.firestore().collection('bookings').doc(bookingId).update({
            recordingUrl: fileUrl,
            recordingDuration: duration,
            status: 'completed'
        });

        return res.status(200).send('OK');
    }
}

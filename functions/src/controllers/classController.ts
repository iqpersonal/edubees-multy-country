import { Request, Response } from 'express';
import { firebaseAdmin } from '../config/firebase';
import { RtcTokenBuilder, RtcRole } from 'agora-access-token';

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

        // Verify user is participant (Skip for demo/test bookings)
        if (!bookingId.startsWith('demo_booking_')) {
            if (booking?.studentId !== userId && booking?.tutorId !== userId) {
                console.log(`Unauthorized Join Attempt: User ${userId} is not Student ${booking?.studentId} or Tutor ${booking?.tutorId}`);
                return res.status(403).json({
                    error: `Unauthorized: User ${userId} != Student ${booking?.studentId}`
                });
            }
        }

        // Generate Agora Token
        const agoraAppId = process.env.AGORA_APP_ID;
        const agoraAppCertificate = process.env.AGORA_APP_CERTIFICATE;

        if (!agoraAppId || !agoraAppCertificate) {
            console.error("Agora credentials missing");
            return res.status(500).json({ error: "Server configuration error" });
        }

        const channelName = bookingId;
        // UIDs: 
        // 0 for web (let Agora assign) or a numeric hash of userId?
        // Mobile app sends uid 0 in joinChannel usually.
        // For simplicity and to match the mobile join logic (which might use int uid),
        // let's use 0 for now or a consistent mapping. 
        // Ideally we map userId (string) to a 32-bit int.

        // Simple hash to int
        let intUid = 0;
        for (let i = 0; i < userId.length; i++) {
            intUid = ((intUid << 5) - intUid) + userId.charCodeAt(i);
            intUid |= 0;
        }
        // Ensure positive
        intUid = Math.abs(intUid);

        // Token validity time
        const role = RtcRole.PUBLISHER;
        const expirationTimeInSeconds = 3600;
        const currentTimestamp = Math.floor(Date.now() / 1000);
        const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

        const token = RtcTokenBuilder.buildTokenWithUid(
            agoraAppId,
            agoraAppCertificate,
            channelName,
            intUid,
            role,
            privilegeExpiredTs
        );

        return res.json({
            channelName,
            token,
            appId: agoraAppId,
            uid: intUid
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

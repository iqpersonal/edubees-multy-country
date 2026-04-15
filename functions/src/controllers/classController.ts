import { Request, Response } from 'express';
import { firebaseAdmin } from '../config/firebase';
import { RtcTokenBuilder, RtcRole } from 'agora-access-token';
import crypto from 'crypto';

// Agora webhook signature verification
function verifyAgoraSignature(req: Request): boolean {
    const signature = req.headers['agora-signature'] as string;
    const secret = process.env.AGORA_APP_CERTIFICATE;
    if (!signature || !secret) return false;

    const body = JSON.stringify(req.body);
    const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

export class ClassController {
    /**
     * Generates a token for the student/tutor to join the Agora channel.
     */
    async joinClass(req: Request, res: Response) {
        const { bookingId } = req.params;
        const userId = (req as any).user.userId; // From Auth Middleware

        if (!bookingId || typeof bookingId !== 'string' || bookingId.length > 128) {
            return res.status(400).json({ error: 'Invalid booking ID' });
        }

        const db = firebaseAdmin.firestore();
        const bookingDoc = await db.collection('bookings').doc(bookingId).get();

        if (!bookingDoc.exists) {
            return res.status(404).json({ error: 'Booking not found' });
        }

        const booking = bookingDoc.data();

        // Verify user is participant — generic error to prevent info leakage
        if (booking?.studentId !== userId && booking?.tutorId !== userId) {
            console.warn(`Unauthorized class join attempt for booking ${bookingId}`);
            return res.status(403).json({ error: 'Unauthorized' });
        }

        // Generate Agora Token
        const agoraAppId = process.env.AGORA_APP_ID;
        const agoraAppCertificate = process.env.AGORA_APP_CERTIFICATE;

        if (!agoraAppId || !agoraAppCertificate) {
            console.error("Agora credentials missing");
            return res.status(500).json({ error: "Server configuration error" });
        }

        const channelName = bookingId;

        // Simple hash to int for Agora UID
        let intUid = 0;
        for (let i = 0; i < userId.length; i++) {
            intUid = ((intUid << 5) - intUid) + userId.charCodeAt(i);
            intUid |= 0;
        }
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
     * Webhook endpoint to save recording details after class ends.
     * Requires Agora webhook signature verification.
     */
    async handleRecordingCallback(req: Request, res: Response) {
        // Verify webhook authenticity
        if (!verifyAgoraSignature(req)) {
            console.warn('Recording callback: invalid signature');
            return res.status(401).json({ error: 'Invalid webhook signature' });
        }

        const { channelName, fileUrl, duration } = req.body;

        if (!channelName || typeof channelName !== 'string') {
            return res.status(400).json({ error: 'Invalid channel name' });
        }

        if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('https://')) {
            return res.status(400).json({ error: 'Invalid file URL' });
        }

        const bookingId = channelName;

        // Verify booking exists before updating
        const bookingDoc = await firebaseAdmin.firestore().collection('bookings').doc(bookingId).get();
        if (!bookingDoc.exists) {
            return res.status(404).json({ error: 'Booking not found' });
        }

        await firebaseAdmin.firestore().collection('bookings').doc(bookingId).update({
            recordingUrl: fileUrl,
            recordingDuration: typeof duration === 'number' ? duration : 0,
            status: 'completed'
        });

        return res.status(200).send('OK');
    }
}

"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClassController = void 0;
const firebase_1 = require("../config/firebase");
class ClassController {
    /**
     * Generates a token for the student/tutor to join the Agora channel.
     */
    joinClass(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            const { bookingId } = req.params;
            const userId = req.user.userId; // From Auth Middleware
            const db = firebase_1.firebaseAdmin.firestore();
            const bookingDoc = yield db.collection('bookings').doc(bookingId).get();
            if (!bookingDoc.exists) {
                return res.status(404).json({ error: 'Booking not found' });
            }
            const booking = bookingDoc.data();
            // Verify user is participant
            if ((booking === null || booking === void 0 ? void 0 : booking.studentId) !== userId && (booking === null || booking === void 0 ? void 0 : booking.tutorId) !== userId) {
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
        });
    }
    /**
     * Webhook or endpoint to save recording details after class ends.
     */
    handleRecordingCallback(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            const { channelName, fileUrl, duration } = req.body;
            // channelName is usually the bookingId in our logic
            const bookingId = channelName;
            yield firebase_1.firebaseAdmin.firestore().collection('bookings').doc(bookingId).update({
                recordingUrl: fileUrl,
                recordingDuration: duration,
                status: 'completed'
            });
            return res.status(200).send('OK');
        });
    }
}
exports.ClassController = ClassController;

import { Request, Response } from 'express';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import crypto from 'crypto';

const db = getFirestore();

function sanitizeText(text: string): string {
  return text.replace(/<script[^>]*>.*?<\/script>/gi, '').replace(/<iframe[^>]*>.*?<\/iframe>/gi, '').trim();
}

function isCreatorRole(role: string): boolean {
  return ['tutor', 'teacher', 'creator', 'admin', 'super-admin'].includes(role);
}

export class WorkshopController {

  // --- Workshop CRUD ---

  createWorkshop = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      if (!isCreatorRole(user.role)) return res.status(403).json({ error: 'Only creators can create workshops' });
      const { title, description, scheduledAt, duration, price, currency, maxAttendees, coverImage, tags, subject, level } = req.body;
      if (!title || !scheduledAt || !duration) return res.status(400).json({ error: 'Title, scheduledAt, and duration are required' });
      const channelName = `workshop_${crypto.randomBytes(8).toString('hex')}`;
      const workshop = {
        title: sanitizeText(title), description: sanitizeText(description || ''),
        creatorId: user.uid, creatorName: user.name || '',
        scheduledAt: Timestamp.fromDate(new Date(scheduledAt)), duration: Math.max(15, Math.min(480, duration)),
        price: price || 0, currency: currency || 'INR',
        maxAttendees: maxAttendees || 100, registeredCount: 0,
        status: 'scheduled', coverImage: coverImage || '',
        tags: (tags || []).map((t: string) => sanitizeText(t)),
        subject: sanitizeText(subject || ''), level: sanitizeText(level || ''),
        recordingUrl: '', agoraChannelName: channelName,
        createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
      };
      const ref = await db.collection('workshops').add(workshop);
      res.status(201).json({ id: ref.id, ...workshop });
    } catch (e: any) { res.status(500).json({ error: 'Failed to create workshop' }); }
  };

  updateWorkshop = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const doc = await db.collection('workshops').doc(workshopId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Workshop not found' });
      if (doc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role))
        return res.status(403).json({ error: 'Not authorized' });
      const allowed = ['title', 'description', 'scheduledAt', 'duration', 'price', 'currency', 'maxAttendees', 'coverImage', 'tags', 'subject', 'level', 'status'];
      const updates: any = { updatedAt: Timestamp.now() };
      for (const key of allowed) {
        if (req.body[key] !== undefined) {
          if (key === 'scheduledAt') updates[key] = Timestamp.fromDate(new Date(req.body[key]));
          else if (typeof req.body[key] === 'string') updates[key] = sanitizeText(req.body[key]);
          else updates[key] = req.body[key];
        }
      }
      await db.collection('workshops').doc(workshopId).update(updates);
      res.json({ id: workshopId, ...updates });
    } catch (e: any) { res.status(500).json({ error: 'Failed to update workshop' }); }
  };

  getWorkshop = async (req: Request, res: Response) => {
    try {
      const { workshopId } = req.params;
      const doc = await db.collection('workshops').doc(workshopId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Workshop not found' });
      res.json({ id: doc.id, ...doc.data() });
    } catch (e: any) { res.status(500).json({ error: 'Failed to get workshop' }); }
  };

  listWorkshops = async (req: Request, res: Response) => {
    try {
      let q: any = db.collection('workshops');
      if (req.query.creatorId) q = q.where('creatorId', '==', req.query.creatorId);
      if (req.query.status) q = q.where('status', '==', req.query.status);
      else q = q.where('status', 'in', ['scheduled', 'live']);
      const snap = await q.orderBy('scheduledAt', 'asc').limit(50).get();
      res.json(snap.docs.map((d: any) => ({ id: d.id, ...d.data() })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to list workshops' }); }
  };
  // --- Registration ---

  register = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const wsDoc = await db.collection('workshops').doc(workshopId).get();
      if (!wsDoc.exists) return res.status(404).json({ error: 'Workshop not found' });
      const ws = wsDoc.data()!;
      if (ws.status === 'cancelled') return res.status(400).json({ error: 'Workshop is cancelled' });
      if (ws.registeredCount >= ws.maxAttendees) return res.status(400).json({ error: 'Workshop is full' });
      const existing = await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).get();
      if (existing.exists) return res.status(400).json({ error: 'Already registered' });
      const reg = {
        workshopId, userId: user.uid, userName: user.name || '',
        paymentStatus: ws.price > 0 ? 'pending' : 'free',
        attended: false, registeredAt: Timestamp.now(),
      };
      await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).set(reg);
      await db.collection('workshops').doc(workshopId).update({ registeredCount: FieldValue.increment(1) });
      res.status(201).json(reg);
    } catch (e: any) { res.status(500).json({ error: 'Failed to register' }); }
  };

  cancelRegistration = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const regDoc = await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).get();
      if (!regDoc.exists) return res.status(404).json({ error: 'Not registered' });
      await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).delete();
      await db.collection('workshops').doc(workshopId).update({ registeredCount: FieldValue.increment(-1) });
      res.json({ message: 'Registration cancelled' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to cancel registration' }); }
  };

  getRegistration = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const doc = await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).get();
      if (!doc.exists) return res.json(null);
      res.json({ id: doc.id, ...doc.data() });
    } catch (e: any) { res.status(500).json({ error: 'Failed to get registration' }); }
  };

  listRegistrations = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const wsDoc = await db.collection('workshops').doc(workshopId).get();
      if (!wsDoc.exists) return res.status(404).json({ error: 'Workshop not found' });
      if (wsDoc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role))
        return res.status(403).json({ error: 'Not authorized' });
      const snap = await db.collection('workshops').doc(workshopId).collection('registrations').orderBy('registeredAt', 'desc').get();
      res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to list registrations' }); }
  };

  // --- Live Session ---

  goLive = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const wsDoc = await db.collection('workshops').doc(workshopId).get();
      if (!wsDoc.exists) return res.status(404).json({ error: 'Workshop not found' });
      if (wsDoc.data()!.creatorId !== user.uid) return res.status(403).json({ error: 'Only the creator can go live' });
      await db.collection('workshops').doc(workshopId).update({ status: 'live', updatedAt: Timestamp.now() });
      const ws = wsDoc.data()!;
      // Generate Agora token for the host
      const { RtcTokenBuilder, RtcRole } = require('agora-access-token');
      const appId = process.env.AGORA_APP_ID;
      const appCert = process.env.AGORA_APP_CERTIFICATE;
      const channelName = ws.agoraChannelName;
      const uid = 0;
      const expireTime = Math.floor(Date.now() / 1000) + (ws.duration * 60) + 1800; // duration + 30min buffer
      const token = RtcTokenBuilder.buildTokenWithUid(appId, appCert, channelName, uid, RtcRole.PUBLISHER, expireTime);
      res.json({ channelName, token, appId, uid, role: 'host' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to go live' }); }
  };

  joinLive = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const wsDoc = await db.collection('workshops').doc(workshopId).get();
      if (!wsDoc.exists) return res.status(404).json({ error: 'Workshop not found' });
      const ws = wsDoc.data()!;
      if (ws.status !== 'live') return res.status(400).json({ error: 'Workshop is not live' });
      const regDoc = await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).get();
      if (!regDoc.exists && ws.creatorId !== user.uid) return res.status(403).json({ error: 'Not registered' });
      // Mark attendance
      if (regDoc.exists) await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).update({ attended: true });
      const { RtcTokenBuilder, RtcRole } = require('agora-access-token');
      const appId = process.env.AGORA_APP_ID;
      const appCert = process.env.AGORA_APP_CERTIFICATE;
      const channelName = ws.agoraChannelName;
      const uid = 0;
      const expireTime = Math.floor(Date.now() / 1000) + (ws.duration * 60) + 1800;
      const role = ws.creatorId === user.uid ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;
      const token = RtcTokenBuilder.buildTokenWithUid(appId, appCert, channelName, uid, role, expireTime);
      res.json({ channelName, token, appId, uid, role: ws.creatorId === user.uid ? 'host' : 'audience' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to join live' }); }
  };

  endWorkshop = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const wsDoc = await db.collection('workshops').doc(workshopId).get();
      if (!wsDoc.exists) return res.status(404).json({ error: 'Workshop not found' });
      if (wsDoc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role))
        return res.status(403).json({ error: 'Not authorized' });
      await db.collection('workshops').doc(workshopId).update({ status: 'completed', updatedAt: Timestamp.now() });
      res.json({ message: 'Workshop ended' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to end workshop' }); }
  };

  setRecording = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const { recordingUrl } = req.body;
      const wsDoc = await db.collection('workshops').doc(workshopId).get();
      if (!wsDoc.exists) return res.status(404).json({ error: 'Workshop not found' });
      if (wsDoc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role))
        return res.status(403).json({ error: 'Not authorized' });
      await db.collection('workshops').doc(workshopId).update({ recordingUrl, updatedAt: Timestamp.now() });
      res.json({ message: 'Recording saved' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to save recording' }); }
  };
}
  // --- Registration ---

  register = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const wsDoc = await db.collection('workshops').doc(workshopId).get();
      if (!wsDoc.exists) return res.status(404).json({ error: 'Workshop not found' });
      const ws = wsDoc.data()!;
      if (ws.status === 'cancelled') return res.status(400).json({ error: 'Workshop is cancelled' });
      if (ws.registeredCount >= ws.maxAttendees) return res.status(400).json({ error: 'Workshop is full' });
      const existing = await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).get();
      if (existing.exists) return res.status(400).json({ error: 'Already registered' });
      const reg = {
        workshopId, userId: user.uid, userName: user.name || '',
        paymentStatus: ws.price > 0 ? 'pending' : 'free',
        attended: false, registeredAt: Timestamp.now(),
      };
      await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).set(reg);
      await db.collection('workshops').doc(workshopId).update({ registeredCount: FieldValue.increment(1) });
      res.status(201).json(reg);
    } catch (e: any) { res.status(500).json({ error: 'Failed to register' }); }
  };

  cancelRegistration = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const regDoc = await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).get();
      if (!regDoc.exists) return res.status(404).json({ error: 'Not registered' });
      await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).delete();
      await db.collection('workshops').doc(workshopId).update({ registeredCount: FieldValue.increment(-1) });
      res.json({ message: 'Registration cancelled' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to cancel registration' }); }
  };

  getRegistration = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const doc = await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).get();
      if (!doc.exists) return res.json(null);
      res.json({ id: doc.id, ...doc.data() });
    } catch (e: any) { res.status(500).json({ error: 'Failed to get registration' }); }
  };

  listRegistrations = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const wsDoc = await db.collection('workshops').doc(workshopId).get();
      if (!wsDoc.exists) return res.status(404).json({ error: 'Workshop not found' });
      if (wsDoc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role))
        return res.status(403).json({ error: 'Not authorized' });
      const snap = await db.collection('workshops').doc(workshopId).collection('registrations').orderBy('registeredAt', 'desc').get();
      res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to list registrations' }); }
  };

  // --- Live Session ---

  goLive = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const wsDoc = await db.collection('workshops').doc(workshopId).get();
      if (!wsDoc.exists) return res.status(404).json({ error: 'Workshop not found' });
      if (wsDoc.data()!.creatorId !== user.uid) return res.status(403).json({ error: 'Only the creator can go live' });
      await db.collection('workshops').doc(workshopId).update({ status: 'live', updatedAt: Timestamp.now() });
      const ws = wsDoc.data()!;
      // Generate Agora token for the host
      const { RtcTokenBuilder, RtcRole } = require('agora-access-token');
      const appId = process.env.AGORA_APP_ID;
      const appCert = process.env.AGORA_APP_CERTIFICATE;
      const channelName = ws.agoraChannelName;
      const uid = 0;
      const expireTime = Math.floor(Date.now() / 1000) + (ws.duration * 60) + 1800; // duration + 30min buffer
      const token = RtcTokenBuilder.buildTokenWithUid(appId, appCert, channelName, uid, RtcRole.PUBLISHER, expireTime);
      res.json({ channelName, token, appId, uid, role: 'host' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to go live' }); }
  };

  joinLive = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const wsDoc = await db.collection('workshops').doc(workshopId).get();
      if (!wsDoc.exists) return res.status(404).json({ error: 'Workshop not found' });
      const ws = wsDoc.data()!;
      if (ws.status !== 'live') return res.status(400).json({ error: 'Workshop is not live' });
      const regDoc = await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).get();
      if (!regDoc.exists && ws.creatorId !== user.uid) return res.status(403).json({ error: 'Not registered' });
      // Mark attendance
      if (regDoc.exists) await db.collection('workshops').doc(workshopId).collection('registrations').doc(user.uid).update({ attended: true });
      const { RtcTokenBuilder, RtcRole } = require('agora-access-token');
      const appId = process.env.AGORA_APP_ID;
      const appCert = process.env.AGORA_APP_CERTIFICATE;
      const channelName = ws.agoraChannelName;
      const uid = 0;
      const expireTime = Math.floor(Date.now() / 1000) + (ws.duration * 60) + 1800;
      const role = ws.creatorId === user.uid ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;
      const token = RtcTokenBuilder.buildTokenWithUid(appId, appCert, channelName, uid, role, expireTime);
      res.json({ channelName, token, appId, uid, role: ws.creatorId === user.uid ? 'host' : 'audience' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to join live' }); }
  };

  endWorkshop = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const wsDoc = await db.collection('workshops').doc(workshopId).get();
      if (!wsDoc.exists) return res.status(404).json({ error: 'Workshop not found' });
      if (wsDoc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role))
        return res.status(403).json({ error: 'Not authorized' });
      await db.collection('workshops').doc(workshopId).update({ status: 'completed', updatedAt: Timestamp.now() });
      res.json({ message: 'Workshop ended' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to end workshop' }); }
  };

  setRecording = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { workshopId } = req.params;
      const { recordingUrl } = req.body;
      const wsDoc = await db.collection('workshops').doc(workshopId).get();
      if (!wsDoc.exists) return res.status(404).json({ error: 'Workshop not found' });
      if (wsDoc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role))
        return res.status(403).json({ error: 'Not authorized' });
      await db.collection('workshops').doc(workshopId).update({ recordingUrl, updatedAt: Timestamp.now() });
      res.json({ message: 'Recording saved' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to save recording' }); }
  };
}
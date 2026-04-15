import { Request, Response } from 'express';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';

const db = getFirestore();

function sanitizeText(text: string): string {
  return text.replace(/<script[^>]*>.*?<\/script>/gi, '').replace(/<iframe[^>]*>.*?<\/iframe>/gi, '').trim();
}

function isCreatorRole(role: string): boolean {
  return ['tutor', 'teacher', 'creator', 'admin', 'super-admin'].includes(role);
}

export class MembershipController {

  // --- Plan CRUD (Creator side) ---

  createPlan = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      if (!isCreatorRole(user.role)) return res.status(403).json({ error: 'Only creators can create plans' });

      const { name, description, price, currency, billingCycle, benefits, gatedCourseIds, gatedCommunityIds, gatedWorkshopAccess } = req.body;
      if (!name || !description || price == null || !billingCycle) {
        return res.status(400).json({ error: 'name, description, price, billingCycle are required' });
      }
      if (!['monthly', 'yearly'].includes(billingCycle)) {
        return res.status(400).json({ error: 'billingCycle must be monthly or yearly' });
      }
      if (typeof price !== 'number' || price < 0) {
        return res.status(400).json({ error: 'price must be a non-negative number' });
      }

      const plan = {
        creatorId: user.uid,
        creatorName: user.name || '',
        name: sanitizeText(name).substring(0, 100),
        description: sanitizeText(description).substring(0, 2000),
        price,
        currency: currency || 'INR',
        billingCycle,
        benefits: Array.isArray(benefits) ? benefits.map((b: string) => sanitizeText(b).substring(0, 200)).slice(0, 20) : [],
        gatedCourseIds: Array.isArray(gatedCourseIds) ? gatedCourseIds.slice(0, 50) : [],
        gatedCommunityIds: Array.isArray(gatedCommunityIds) ? gatedCommunityIds.slice(0, 20) : [],
        gatedWorkshopAccess: !!gatedWorkshopAccess,
        isActive: true,
        subscriberCount: 0,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      const docRef = await db.collection('membershipPlans').add(plan);
      res.status(201).json({ id: docRef.id, ...plan });
    } catch (e: any) { res.status(500).json({ error: 'Failed to create plan' }); }
  };

  updatePlan = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { planId } = req.params;
      const doc = await db.collection('membershipPlans').doc(planId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Plan not found' });
      if (doc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role)) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const allowed = ['name', 'description', 'price', 'currency', 'billingCycle', 'benefits', 'gatedCourseIds', 'gatedCommunityIds', 'gatedWorkshopAccess', 'isActive'];
      const updates: any = { updatedAt: Timestamp.now() };
      for (const key of allowed) {
        if (req.body[key] !== undefined) {
          if (key === 'name' || key === 'description') updates[key] = sanitizeText(req.body[key]).substring(0, key === 'name' ? 100 : 2000);
          else if (key === 'benefits') updates[key] = Array.isArray(req.body[key]) ? req.body[key].map((b: string) => sanitizeText(b).substring(0, 200)).slice(0, 20) : [];
          else updates[key] = req.body[key];
        }
      }

      await db.collection('membershipPlans').doc(planId).update(updates);
      res.json({ id: planId, ...updates });
    } catch (e: any) { res.status(500).json({ error: 'Failed to update plan' }); }
  };

  getPlan = async (req: Request, res: Response) => {
    try {
      const { planId } = req.params;
      const doc = await db.collection('membershipPlans').doc(planId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Plan not found' });
      res.json({ id: doc.id, ...doc.data() });
    } catch (e: any) { res.status(500).json({ error: 'Failed to get plan' }); }
  };

  listPlans = async (req: Request, res: Response) => {
    try {
      const { creatorId } = req.query;
      let query: any = db.collection('membershipPlans').where('isActive', '==', true);
      if (creatorId) query = query.where('creatorId', '==', creatorId);
      query = query.orderBy('createdAt', 'desc');
      const snap = await query.get();
      res.json(snap.docs.map((d: any) => ({ id: d.id, ...d.data() })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to list plans' }); }
  };

  myPlans = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const snap = await db.collection('membershipPlans').where('creatorId', '==', user.uid).orderBy('createdAt', 'desc').get();
      res.json(snap.docs.map((d: any) => ({ id: d.id, ...d.data() })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to list plans' }); }
  };
  // --- Subscription lifecycle (Member side) ---

  subscribe = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { planId } = req.params;
      const planDoc = await db.collection('membershipPlans').doc(planId).get();
      if (!planDoc.exists) return res.status(404).json({ error: 'Plan not found' });
      const plan = planDoc.data()!;
      if (!plan.isActive) return res.status(400).json({ error: 'Plan is no longer active' });

      // Check existing active membership for same plan
      const existing = await db.collection('memberships')
        .where('userId', '==', user.uid)
        .where('planId', '==', planId)
        .where('status', '==', 'active')
        .limit(1).get();
      if (!existing.empty) return res.status(400).json({ error: 'Already subscribed to this plan' });

      const now = Timestamp.now();
      const renewDate = new Date();
      if (plan.billingCycle === 'monthly') renewDate.setMonth(renewDate.getMonth() + 1);
      else renewDate.setFullYear(renewDate.getFullYear() + 1);

      const membership = {
        userId: user.uid,
        userName: user.name || '',
        planId,
        creatorId: plan.creatorId,
        status: plan.price > 0 ? 'pending' : 'active',
        startDate: now,
        renewDate: Timestamp.fromDate(renewDate),
      };

      const docRef = await db.collection('memberships').add(membership);
      await db.collection('membershipPlans').doc(planId).update({ subscriberCount: FieldValue.increment(1) });
      res.status(201).json({ id: docRef.id, ...membership });
    } catch (e: any) { res.status(500).json({ error: 'Failed to subscribe' }); }
  };

  cancelMembership = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { membershipId } = req.params;
      const doc = await db.collection('memberships').doc(membershipId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Membership not found' });
      if (doc.data()!.userId !== user.uid) return res.status(403).json({ error: 'Not authorized' });
      if (doc.data()!.status !== 'active') return res.status(400).json({ error: 'Membership is not active' });

      await db.collection('memberships').doc(membershipId).update({
        status: 'cancelled',
        cancelledAt: Timestamp.now(),
      });
      await db.collection('membershipPlans').doc(doc.data()!.planId).update({ subscriberCount: FieldValue.increment(-1) });
      res.json({ message: 'Membership cancelled' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to cancel membership' }); }
  };

  getMyMemberships = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const snap = await db.collection('memberships')
        .where('userId', '==', user.uid)
        .orderBy('startDate', 'desc').get();
      const memberships = snap.docs.map(d => ({ id: d.id, ...d.data() }));

      // Enrich with plan data
      const planIds = [...new Set(memberships.map((m: any) => m.planId))];
      const plans: any = {};
      for (const pid of planIds) {
        const pDoc = await db.collection('membershipPlans').doc(pid).get();
        if (pDoc.exists) plans[pid] = { id: pDoc.id, ...pDoc.data() };
      }

      res.json(memberships.map((m: any) => ({ ...m, plan: plans[m.planId] || null })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to get memberships' }); }
  };

  getSubscribers = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { planId } = req.params;
      const planDoc = await db.collection('membershipPlans').doc(planId).get();
      if (!planDoc.exists) return res.status(404).json({ error: 'Plan not found' });
      if (planDoc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role)) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      const snap = await db.collection('memberships')
        .where('planId', '==', planId)
        .where('status', '==', 'active')
        .orderBy('startDate', 'desc').get();
      res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to get subscribers' }); }
  };

  // --- Access check ---

  checkAccess = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { creatorId, contentType, contentId } = req.query;

      if (!creatorId) return res.status(400).json({ error: 'creatorId is required' });

      // Get all active memberships for this user with this creator
      const snap = await db.collection('memberships')
        .where('userId', '==', user.uid)
        .where('creatorId', '==', creatorId)
        .where('status', '==', 'active').get();

      if (snap.empty) return res.json({ hasAccess: false, reason: 'No active membership' });

      // Check if any membership plan grants access to this content
      for (const mDoc of snap.docs) {
        const m = mDoc.data();
        const planDoc = await db.collection('membershipPlans').doc(m.planId).get();
        if (!planDoc.exists) continue;
        const plan = planDoc.data()!;

        if (contentType === 'course' && contentId && plan.gatedCourseIds.includes(contentId)) {
          return res.json({ hasAccess: true, membershipId: mDoc.id, planName: plan.name });
        }
        if (contentType === 'community' && contentId && plan.gatedCommunityIds.includes(contentId)) {
          return res.json({ hasAccess: true, membershipId: mDoc.id, planName: plan.name });
        }
        if (contentType === 'workshop' && plan.gatedWorkshopAccess) {
          return res.json({ hasAccess: true, membershipId: mDoc.id, planName: plan.name });
        }
        // If no specific content gating, membership itself grants access
        if (!contentType) {
          return res.json({ hasAccess: true, membershipId: mDoc.id, planName: plan.name });
        }
      }

      return res.json({ hasAccess: false, reason: 'Content not included in your plan' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to check access' }); }
  };
}
  // --- Subscription lifecycle (Member side) ---

  subscribe = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { planId } = req.params;
      const planDoc = await db.collection('membershipPlans').doc(planId).get();
      if (!planDoc.exists) return res.status(404).json({ error: 'Plan not found' });
      const plan = planDoc.data()!;
      if (!plan.isActive) return res.status(400).json({ error: 'Plan is no longer active' });

      // Check existing active membership for same plan
      const existing = await db.collection('memberships')
        .where('userId', '==', user.uid)
        .where('planId', '==', planId)
        .where('status', '==', 'active')
        .limit(1).get();
      if (!existing.empty) return res.status(400).json({ error: 'Already subscribed to this plan' });

      const now = Timestamp.now();
      const renewDate = new Date();
      if (plan.billingCycle === 'monthly') renewDate.setMonth(renewDate.getMonth() + 1);
      else renewDate.setFullYear(renewDate.getFullYear() + 1);

      const membership = {
        userId: user.uid,
        userName: user.name || '',
        planId,
        creatorId: plan.creatorId,
        status: plan.price > 0 ? 'pending' : 'active',
        startDate: now,
        renewDate: Timestamp.fromDate(renewDate),
      };

      const docRef = await db.collection('memberships').add(membership);
      await db.collection('membershipPlans').doc(planId).update({ subscriberCount: FieldValue.increment(1) });
      res.status(201).json({ id: docRef.id, ...membership });
    } catch (e: any) { res.status(500).json({ error: 'Failed to subscribe' }); }
  };

  cancelMembership = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { membershipId } = req.params;
      const doc = await db.collection('memberships').doc(membershipId).get();
      if (!doc.exists) return res.status(404).json({ error: 'Membership not found' });
      if (doc.data()!.userId !== user.uid) return res.status(403).json({ error: 'Not authorized' });
      if (doc.data()!.status !== 'active') return res.status(400).json({ error: 'Membership is not active' });

      await db.collection('memberships').doc(membershipId).update({
        status: 'cancelled',
        cancelledAt: Timestamp.now(),
      });
      await db.collection('membershipPlans').doc(doc.data()!.planId).update({ subscriberCount: FieldValue.increment(-1) });
      res.json({ message: 'Membership cancelled' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to cancel membership' }); }
  };

  getMyMemberships = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const snap = await db.collection('memberships')
        .where('userId', '==', user.uid)
        .orderBy('startDate', 'desc').get();
      const memberships = snap.docs.map(d => ({ id: d.id, ...d.data() }));

      // Enrich with plan data
      const planIds = [...new Set(memberships.map((m: any) => m.planId))];
      const plans: any = {};
      for (const pid of planIds) {
        const pDoc = await db.collection('membershipPlans').doc(pid).get();
        if (pDoc.exists) plans[pid] = { id: pDoc.id, ...pDoc.data() };
      }

      res.json(memberships.map((m: any) => ({ ...m, plan: plans[m.planId] || null })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to get memberships' }); }
  };

  getSubscribers = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { planId } = req.params;
      const planDoc = await db.collection('membershipPlans').doc(planId).get();
      if (!planDoc.exists) return res.status(404).json({ error: 'Plan not found' });
      if (planDoc.data()!.creatorId !== user.uid && !['admin', 'super-admin'].includes(user.role)) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      const snap = await db.collection('memberships')
        .where('planId', '==', planId)
        .where('status', '==', 'active')
        .orderBy('startDate', 'desc').get();
      res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e: any) { res.status(500).json({ error: 'Failed to get subscribers' }); }
  };

  // --- Access check ---

  checkAccess = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { creatorId, contentType, contentId } = req.query;

      if (!creatorId) return res.status(400).json({ error: 'creatorId is required' });

      // Get all active memberships for this user with this creator
      const snap = await db.collection('memberships')
        .where('userId', '==', user.uid)
        .where('creatorId', '==', creatorId)
        .where('status', '==', 'active').get();

      if (snap.empty) return res.json({ hasAccess: false, reason: 'No active membership' });

      // Check if any membership plan grants access to this content
      for (const mDoc of snap.docs) {
        const m = mDoc.data();
        const planDoc = await db.collection('membershipPlans').doc(m.planId).get();
        if (!planDoc.exists) continue;
        const plan = planDoc.data()!;

        if (contentType === 'course' && contentId && plan.gatedCourseIds.includes(contentId)) {
          return res.json({ hasAccess: true, membershipId: mDoc.id, planName: plan.name });
        }
        if (contentType === 'community' && contentId && plan.gatedCommunityIds.includes(contentId)) {
          return res.json({ hasAccess: true, membershipId: mDoc.id, planName: plan.name });
        }
        if (contentType === 'workshop' && plan.gatedWorkshopAccess) {
          return res.json({ hasAccess: true, membershipId: mDoc.id, planName: plan.name });
        }
        // If no specific content gating, membership itself grants access
        if (!contentType) {
          return res.json({ hasAccess: true, membershipId: mDoc.id, planName: plan.name });
        }
      }

      return res.json({ hasAccess: false, reason: 'Content not included in your plan' });
    } catch (e: any) { res.status(500).json({ error: 'Failed to check access' }); }
  };
}
import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { CreatorSubscriptionService } from '../services/creatorSubscriptionService';

const router = Router();
const subscriptionService = new CreatorSubscriptionService();

// GET /creator/plans — public list of plans
router.get('/plans', async (req, res) => {
    try {
        const plans = await subscriptionService.getPlans();
        return res.json(plans);
    } catch (error) {
        console.error('Error fetching plans:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// GET /creator/subscription — get current user's subscription
router.get('/subscription', authMiddleware as any, async (req, res) => {
    try {
        const uid = (req as AuthRequest).user?.userId;
        if (!uid) return res.status(401).json({ error: 'Unauthorized' });

        let sub = await subscriptionService.getSubscription(uid);
        if (!sub) {
            sub = await subscriptionService.createFreeSubscription(uid);
        }
        return res.json(sub);
    } catch (error) {
        console.error('Error fetching subscription:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// POST /creator/subscribe — upgrade plan
router.post('/subscribe', authMiddleware as any, async (req, res) => {
    try {
        const uid = (req as AuthRequest).user?.userId;
        if (!uid) return res.status(401).json({ error: 'Unauthorized' });

        const { tier, billingCycle } = req.body;
        if (!tier || !['pro', 'business'].includes(tier)) {
            return res.status(400).json({ error: 'Invalid tier: must be pro or business' });
        }
        if (!billingCycle || !['monthly', 'yearly'].includes(billingCycle)) {
            return res.status(400).json({ error: 'Invalid billing cycle: must be monthly or yearly' });
        }

        const sub = await subscriptionService.upgradePlan(uid, tier, billingCycle);
        return res.json(sub);
    } catch (error) {
        console.error('Error upgrading plan:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// POST /creator/cancel — cancel subscription
router.post('/cancel', authMiddleware as any, async (req, res) => {
    try {
        const uid = (req as AuthRequest).user?.userId;
        if (!uid) return res.status(401).json({ error: 'Unauthorized' });

        await subscriptionService.cancelSubscription(uid);
        return res.json({ message: 'Subscription cancelled' });
    } catch (error) {
        console.error('Error cancelling subscription:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
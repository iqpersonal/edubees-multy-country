import { Router } from 'express';
import { MembershipController } from '../controllers/membershipController';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const mc = new MembershipController();

router.use(authMiddleware);

// Plans (Creator)
router.post('/plans', mc.createPlan);
router.put('/plans/:planId', mc.updatePlan);
router.get('/plans/mine', mc.myPlans);
router.get('/plans/:planId', mc.getPlan);
router.get('/plans', mc.listPlans);
router.get('/plans/:planId/subscribers', mc.getSubscribers);

// Subscriptions (Member)
router.post('/subscribe/:planId', mc.subscribe);
router.delete('/:membershipId', mc.cancelMembership);
router.get('/mine', mc.getMyMemberships);

// Access check
router.get('/access', mc.checkAccess);

export default router;
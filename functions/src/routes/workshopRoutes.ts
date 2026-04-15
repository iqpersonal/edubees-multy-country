import { Router } from 'express';
import { WorkshopController } from '../controllers/workshopController';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const wc = new WorkshopController();

router.use(authMiddleware);

// CRUD
router.post('/', wc.create);
router.put('/:workshopId', wc.update);
router.get('/:workshopId', wc.getOne);
router.get('/', wc.list);

// Registration
router.post('/:workshopId/register', wc.register);
router.get('/:workshopId/registration', wc.getRegistration);
router.delete('/:workshopId/register', wc.cancelRegistration);
router.get('/:workshopId/registrations', wc.listRegistrations);

// Live
router.post('/:workshopId/go-live', wc.goLive);
router.post('/:workshopId/join', wc.joinLive);
router.post('/:workshopId/end', wc.endWorkshop);
router.post('/:workshopId/recording', wc.setRecording);

export default router;
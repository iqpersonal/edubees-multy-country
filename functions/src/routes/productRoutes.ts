import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { productController } from '../controllers/productController';

const router = Router();

// Public
router.get('/', productController.list);
router.get('/:productId', authenticate, productController.getOne);

// Creator CRUD
router.post('/', authenticate, productController.create);
router.put('/:productId', authenticate, productController.update);
router.delete('/:productId', authenticate, productController.delete);
router.get('/creator/mine', authenticate, productController.myProducts);

// Purchase & Download
router.post('/:productId/purchase', authenticate, productController.purchase);
router.get('/:productId/download', authenticate, productController.download);
router.get('/purchases/mine', authenticate, productController.myPurchases);

// Creator sales
router.get('/sales/mine', authenticate, productController.creatorSales);

export default router;
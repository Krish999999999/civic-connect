import { Router } from 'express';
import * as businessController from '../controllers/businessController.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { businessUpload } from '../config/multer.js';
import { businessSchema, productSchema } from '../validators/index.js';

const router = Router();

router.get('/', optionalAuth, businessController.list);
router.get('/:id', optionalAuth, businessController.getById);

router.post(
  '/',
  authenticate,
  authorize('business_owner', 'admin'),
  businessUpload.single('image'),
  validateBody(businessSchema),
  businessController.create
);

router.put(
  '/:id',
  authenticate,
  authorize('business_owner', 'admin'),
  businessUpload.single('image'),
  validateBody(businessSchema),
  businessController.update
);

router.delete(
  '/:id',
  authenticate,
  authorize('business_owner', 'admin'),
  businessController.remove
);

router.post(
  '/:id/products',
  authenticate,
  authorize('business_owner', 'admin'),
  validateBody(productSchema),
  businessController.createProduct
);

export default router;

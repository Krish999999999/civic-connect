import { Router } from 'express';
import * as businessController from '../controllers/businessController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { productSchema } from '../validators/index.js';

const router = Router();

router.use(authenticate, authorize('business_owner', 'admin'));

router.put('/:id', validateBody(productSchema), businessController.editProduct);
router.delete('/:id', businessController.removeProduct);

export default router;

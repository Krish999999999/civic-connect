import { Router } from 'express';
import * as metaController from '../controllers/metaController.js';

const router = Router();

router.get('/categories', metaController.getCategories);
router.get('/departments', metaController.getDepartments);
router.get('/business-categories', metaController.getBusinessCategories);

export default router;

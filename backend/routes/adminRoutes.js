import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import {
  departmentSchema,
  adminUpdateUserSchema,
  adminUpdateBusinessStatusSchema,
} from '../validators/index.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', adminController.dashboard);
router.get('/analytics', adminController.analytics);
router.get('/reports', adminController.reports);

router.get('/users', adminController.listUsers);
router.patch('/users/:id', validateBody(adminUpdateUserSchema), adminController.updateUser);

router.get('/departments', adminController.listDepartments);
router.post('/departments', validateBody(departmentSchema), adminController.createDepartment);
router.put('/departments/:id', validateBody(departmentSchema), adminController.updateDepartment);
router.delete('/departments/:id', adminController.deleteDepartment);

router.patch(
  '/businesses/:id/status',
  validateBody(adminUpdateBusinessStatusSchema),
  adminController.updateBusinessStatus
);

export default router;

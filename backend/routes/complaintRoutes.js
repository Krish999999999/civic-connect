import { Router } from 'express';
import * as complaintController from '../controllers/complaintController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { complaintUpload } from '../config/multer.js';
import {
  createComplaintSchema,
  updateComplaintStatusSchema,
  assignComplaintSchema,
  feedbackSchema,
} from '../validators/index.js';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  authorize('citizen', 'admin'),
  complaintUpload.array('images', 5),
  validateBody(createComplaintSchema),
  complaintController.create
);

router.get('/', complaintController.list);
router.get('/:id', complaintController.getById);

router.patch(
  '/:id/status',
  authorize('admin'),
  validateBody(updateComplaintStatusSchema),
  complaintController.updateStatus
);

router.patch(
  '/:id/assign',
  authorize('admin'),
  validateBody(assignComplaintSchema),
  complaintController.assign
);

router.post(
  '/:id/feedback',
  authorize('citizen', 'admin'),
  validateBody(feedbackSchema),
  complaintController.addFeedback
);

router.delete('/:id', complaintController.remove);

export default router;

import { Router } from 'express';
import {
  createCategory,
  deleteAdminEvent,
  deleteCategory,
  listAdminEvents,
  listCategories,
} from '../controllers/admin.controller';
import { requireAdmin, requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth, requireAdmin);
router.get('/events', listAdminEvents);
router.delete('/events/:id', deleteAdminEvent);
router.get('/categories', listCategories);
router.post('/categories', createCategory);
router.delete('/categories/:id', deleteCategory);

export default router;

import { Router } from 'express';
import { createEvent, deleteOwnEvent, listPublishedEvents } from '../controllers/event.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { eventPhotos } from '../middleware/upload.middleware';

const router = Router();

router.get('/', listPublishedEvents);
router.post('/', requireAuth, eventPhotos.array('photos', 5), createEvent);
router.delete('/:id', requireAuth, deleteOwnEvent);

export default router;

import { Router } from 'express';
import { emailController } from '../controllers/email.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

// All email routes require an authenticated session
router.use(requireAuth);

router.post('/schedule', emailController.schedule);
router.get('/scheduled', emailController.getScheduled);
router.get('/sent', emailController.getSent);
router.get('/stats', emailController.getStats);
router.post('/parse-recipients', emailController.parseRecipients);
router.get('/:id', emailController.getById);

export default router;

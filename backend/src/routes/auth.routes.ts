import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.get('/google', authController.googleLogin);
router.get('/google/callback', authController.googleCallback);
router.get('/me', requireAuth, authController.getMe);
router.post('/logout', authController.logout);
router.get('/logout', authController.logout);
router.post('/dev-login', authController.devLogin);

export default router;

import { Router } from 'express';
import authRoutes from './auth.routes';
import emailRoutes from './email.routes';
import healthRoutes from './health.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/emails', emailRoutes);
router.use('/health', healthRoutes);

export default router;

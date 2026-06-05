import { Router } from 'express';
import { generateCourse } from '../controllers/ai.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';

const router = Router();

router.post('/generate-course', authMiddleware, requireRole('ADMIN', 'TEACHER'), generateCourse);

export default router;

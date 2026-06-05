import { Router } from 'express';
import { getLessons, getLesson, createLesson, updateLesson, deleteLesson, updateProgress } from '../controllers/lessons.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';

const router = Router();

router.get('/course/:courseId', authMiddleware, getLessons);
router.get('/:id', authMiddleware, getLesson);
router.post('/course/:courseId', authMiddleware, requireRole('TEACHER', 'ADMIN'), createLesson);
router.put('/:id', authMiddleware, requireRole('TEACHER', 'ADMIN'), updateLesson);
router.delete('/:id', authMiddleware, requireRole('TEACHER', 'ADMIN'), deleteLesson);
router.post('/:id/progress', authMiddleware, updateProgress);

export default router;

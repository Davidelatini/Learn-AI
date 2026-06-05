import { Router } from 'express';
import { getCourses, getCourse, createCourse, updateCourse, deleteCourse, enrollCourse } from '../controllers/courses.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';

const router = Router();

router.get('/', getCourses);
router.get('/:id', getCourse);
router.post('/', authMiddleware, requireRole('TEACHER', 'ADMIN'), createCourse);
router.put('/:id', authMiddleware, requireRole('TEACHER', 'ADMIN'), updateCourse);
router.delete('/:id', authMiddleware, requireRole('TEACHER', 'ADMIN'), deleteCourse);
router.post('/:id/enroll', authMiddleware, requireRole('STUDENT'), enrollCourse);

export default router;

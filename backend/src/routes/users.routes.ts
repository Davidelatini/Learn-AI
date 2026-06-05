import { Router } from 'express';
import { getUsers, updateProfile, getMyEnrollments, getMyProgress } from '../controllers/users.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';

const router = Router();

router.get('/', authMiddleware, requireRole('ADMIN'), getUsers);
router.put('/profile', authMiddleware, updateProfile);
router.get('/enrollments', authMiddleware, getMyEnrollments);
router.get('/progress', authMiddleware, getMyProgress);

export default router;

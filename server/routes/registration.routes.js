import { Router } from 'express';
import auth from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { register, getMyRegistrations } from '../controllers/registration.controller.js';

const router = Router();
const studentGuard = [auth, requireRole('student')];

router.post('/', studentGuard, register);
router.get('/my', studentGuard, getMyRegistrations);

export default router;

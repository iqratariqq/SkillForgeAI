import { Router } from 'express';
import auth from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { getCompanyProfile, updateCompanyProfile, getStudentProfile, updateStudentProfile } from '../controllers/profile.controller.js';

const router = Router();

router.get('/company', auth, requireRole('company'), getCompanyProfile);
router.put('/company', auth, requireRole('company'), updateCompanyProfile);
router.get('/student', auth, requireRole('student'), getStudentProfile);
router.put('/student', auth, requireRole('student'), updateStudentProfile);

export default router;

import { Router } from 'express';
import auth from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { getStats, getCompanies, approveCompany, rejectCompany } from '../controllers/admin.controller.js';

const router = Router();
const adminGuard = [auth, requireRole('admin')];

router.get('/stats', adminGuard, getStats);
router.get('/companies', adminGuard, getCompanies);
router.patch('/companies/:id/approve', adminGuard, approveCompany);
router.patch('/companies/:id/reject', adminGuard, rejectCompany);

export default router;

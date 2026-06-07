import { Router } from 'express';
import auth from '../middleware/auth.js';
import { requireRole, requireApproved } from '../middleware/roles.js';
import { submit, getTaskLeaderboard, getTaskStats, getTaskSubmissions } from '../controllers/submission.controller.js';

const router = Router();
const studentGuard = [auth, requireRole('student')];
const companyGuard = [auth, requireRole('company'), requireApproved()];

router.post('/', studentGuard, submit);
router.get('/task/:taskId/leaderboard', companyGuard, getTaskLeaderboard);
router.get('/task/:taskId/stats', companyGuard, getTaskStats);
router.get('/task/:taskId', companyGuard, getTaskSubmissions);

export default router;

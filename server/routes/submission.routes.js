const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requireRole, requireApproved } = require('../middleware/roles');
const {
  submit,
  getTaskLeaderboard,
  getTaskStats,
  getTaskSubmissions,
} = require('../controllers/submission.controller');

// Student submission — auth + student
const studentGuard = [auth, requireRole('student')];

// POST /api/submissions — submit a solution
router.post('/', studentGuard, submit);

// Company views — auth + company + approved
const companyGuard = [auth, requireRole('company'), requireApproved()];

// GET /api/submissions/task/:taskId/leaderboard
router.get('/task/:taskId/leaderboard', companyGuard, getTaskLeaderboard);

// GET /api/submissions/task/:taskId/stats
router.get('/task/:taskId/stats', companyGuard, getTaskStats);

// GET /api/submissions/task/:taskId
router.get('/task/:taskId', companyGuard, getTaskSubmissions);

module.exports = router;

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requireRole, requireApproved } = require('../middleware/roles');
const {
  createTask,
  updateTask,
  publishTask,
  deleteTask,
  getCompanyTasks,
  getCompanyDrafts,
  getTasks,
  getTaskById,
} = require('../controllers/task.controller');

// Student-facing public task routes — require auth + student
const studentGuard = [auth, requireRole('student')];

// GET /api/tasks — open task list for students
router.get('/tasks', studentGuard, getTasks);

// GET /api/tasks/:id — task detail for students
router.get('/tasks/:id', studentGuard, getTaskById);

// Company-facing task management — require auth + company + approved
const companyGuard = [auth, requireRole('company'), requireApproved()];

// GET /api/company/tasks/drafts — must come before /company/tasks/:id
router.get('/company/tasks/drafts', companyGuard, getCompanyDrafts);

// GET /api/company/tasks — all company tasks
router.get('/company/tasks', companyGuard, getCompanyTasks);

// POST /api/tasks — create task
router.post('/tasks', companyGuard, createTask);

// PUT /api/tasks/:id — update draft task
router.put('/tasks/:id', companyGuard, updateTask);

// POST /api/tasks/:id/publish — publish draft → Open
router.post('/tasks/:id/publish', companyGuard, publishTask);

// DELETE /api/tasks/:id — delete draft task
router.delete('/tasks/:id', companyGuard, deleteTask);

module.exports = router;

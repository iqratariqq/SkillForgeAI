import { Router } from 'express';
import auth from '../middleware/auth.js';
import { requireRole, requireApproved } from '../middleware/roles.js';
import {
  createTask, updateTask, publishTask, deleteTask,
  getCompanyTasks, getCompanyDrafts, getTasks, getTaskById,
} from '../controllers/task.controller.js';

const router = Router();
const studentGuard = [auth, requireRole('student')];
const companyGuard = [auth, requireRole('company'), requireApproved()];

// Student routes
router.get('/tasks', studentGuard, getTasks);
router.get('/tasks/:id', studentGuard, getTaskById);

// Company routes — drafts route MUST come before /company/tasks to avoid collision
router.get('/company/tasks/drafts', companyGuard, getCompanyDrafts);
router.get('/company/tasks', companyGuard, getCompanyTasks);
router.post('/tasks', companyGuard, createTask);
router.put('/tasks/:id', companyGuard, updateTask);
router.post('/tasks/:id/publish', companyGuard, publishTask);
router.delete('/tasks/:id', companyGuard, deleteTask);

export default router;

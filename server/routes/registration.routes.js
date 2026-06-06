const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');
const { register, getMyRegistrations } = require('../controllers/registration.controller');

// All registration routes require auth + student role
const studentGuard = [auth, requireRole('student')];

// POST /api/registrations — register for a task
router.post('/', studentGuard, register);

// GET /api/registrations/my — get my registrations
router.get('/my', studentGuard, getMyRegistrations);

module.exports = router;

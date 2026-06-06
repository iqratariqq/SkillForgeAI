const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');
const { getStats, getCompanies, approveCompany, rejectCompany } = require('../controllers/admin.controller');

const adminGuard = [auth, requireRole('admin')];

// GET /api/admin/stats
router.get('/stats', adminGuard, getStats);

// GET /api/admin/companies
router.get('/companies', adminGuard, getCompanies);

// PATCH /api/admin/companies/:id/approve
router.patch('/companies/:id/approve', adminGuard, approveCompany);

// PATCH /api/admin/companies/:id/reject
router.patch('/companies/:id/reject', adminGuard, rejectCompany);

module.exports = router;

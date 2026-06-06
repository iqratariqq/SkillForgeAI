const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requireRole, requireApproved } = require('../middleware/roles');
const {
  getCompanyProfile,
  updateCompanyProfile,
  getStudentProfile,
  updateStudentProfile,
} = require('../controllers/profile.controller');

// Company profile routes — require auth + company role + approved
const companyGuard = [auth, requireRole('company'), requireApproved()];

router.get('/company', companyGuard, getCompanyProfile);
router.put('/company', companyGuard, updateCompanyProfile);

// Student profile routes — require auth + student role
const studentGuard = [auth, requireRole('student')];

router.get('/student', studentGuard, getStudentProfile);
router.put('/student', studentGuard, updateStudentProfile);

module.exports = router;

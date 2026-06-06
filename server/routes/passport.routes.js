const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');
const { getPassport, getMyPassports, toggleVisibility } = require('../controllers/passport.controller');

// Optional auth middleware — attaches user if token present but doesn't block without one
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(); // no token — continue unauthenticated
  }
  // Delegate to auth middleware but don't fail if token missing
  auth(req, res, next);
};

// GET /api/passport/my — student's own passports (must be before /:nanoid)
router.get('/my', auth, requireRole('student'), getMyPassports);

// GET /api/passport/:nanoid — public route (optional auth for owner to see private)
router.get('/:nanoid', optionalAuth, getPassport);

// PATCH /api/passport/:nanoid/visibility — auth + student (owner checked in controller)
router.patch('/:nanoid/visibility', auth, requireRole('student'), toggleVisibility);

module.exports = router;

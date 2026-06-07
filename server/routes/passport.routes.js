import { Router } from 'express';
import auth from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { getPassport, getMyPassports, toggleVisibility } from '../controllers/passport.controller.js';

const router = Router();

// Optional auth — attaches user if token present but doesn't block without one
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return next();
  auth(req, res, next);
};

// /my must be before /:nanoid to avoid param capture
router.get('/my', auth, requireRole('student'), getMyPassports);
router.get('/:nanoid', optionalAuth, getPassport);
router.patch('/:nanoid/visibility', auth, requireRole('student'), toggleVisibility);

export default router;

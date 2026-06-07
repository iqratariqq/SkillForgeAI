import { Router } from 'express';
import auth from '../middleware/auth.js';
import { register, login, logout } from '../controllers/auth.controller.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', auth, logout);

export default router;

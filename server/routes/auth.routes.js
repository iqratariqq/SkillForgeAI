const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { register, login, logout } = require('../controllers/auth.controller');

// POST /api/auth/register
router.post('/register', register);

// POST /api/auth/login
router.post('/login', login);

// POST /api/auth/logout (requires authentication)
router.post('/logout', auth, logout);

module.exports = router;

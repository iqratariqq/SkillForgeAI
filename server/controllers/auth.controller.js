const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const CompanyProfile = require('../models/CompanyProfile');
const { tokenBlacklist } = require('../middleware/auth');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
      approvalStatus: user.approvalStatus,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
};

/**
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;

    // Validate required fields
    if (!email || !password || !role) {
      return res.status(400).json({ error: 'Email, password, and role are required.' });
    }

    // Validate email format
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Invalid email format.' });
    }

    // Validate password length
    if (password.length < 8 || password.length > 64) {
      return res.status(400).json({ error: 'Password must be between 8 and 64 characters.' });
    }

    // Validate role
    if (!['student', 'company'].includes(role)) {
      return res.status(400).json({ error: 'Role must be either "student" or "company".' });
    }

    // Check for duplicate email
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user (pre-save hook sets approvalStatus)
    const user = new User({ email, passwordHash, role });
    await user.save();

    // Create profile stub
    if (role === 'student') {
      await StudentProfile.create({ userId: user._id });
    } else {
      await CompanyProfile.create({ userId: user._id });
    }

    // Company users go to pending — no token
    if (role === 'company') {
      return res.status(201).json({
        message: 'Registration submitted. Your account is awaiting admin approval.',
      });
    }

    // Student users get immediate access
    const token = signToken(user);
    return res.status(201).json({
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        approvalStatus: user.approvalStatus,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Company approval checks
    if (user.role === 'company') {
      if (user.approvalStatus === 'pending') {
        return res.status(403).json({
          error: 'Your account is pending admin approval. Please check back later.',
        });
      }
      if (user.approvalStatus === 'rejected') {
        return res.status(403).json({
          error: `Your account registration was rejected. Reason: ${user.rejectionReason || 'Not specified.'}`,
        });
      }
    }

    const token = signToken(user);
    return res.status(200).json({
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        approvalStatus: user.approvalStatus,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/logout
 */
const logout = async (req, res, next) => {
  try {
    const token = req.token;
    if (token) {
      tokenBlacklist.add(token);
    }
    return res.status(200).json({ message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, logout };

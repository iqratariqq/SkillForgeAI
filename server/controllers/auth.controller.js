import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import CompanyProfile from '../models/CompanyProfile.js';
import { tokenBlacklist } from '../middleware/auth.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (user) =>
  jwt.sign(
    { id: user._id, email: user.email, role: user.role, approvalStatus: user.approvalStatus },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

export const register = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password || !role)
      return res.status(400).json({ error: 'Email, password, and role are required.' });
    if (!EMAIL_REGEX.test(email))
      return res.status(400).json({ error: 'Invalid email format.' });
    if (password.length < 8 || password.length > 64)
      return res.status(400).json({ error: 'Password must be between 8 and 64 characters.' });
    if (!['student', 'company'].includes(role))
      return res.status(400).json({ error: 'Role must be either "student" or "company".' });

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing)
      return res.status(409).json({ error: 'An account with this email already exists.' });

    const passwordHash = await bcrypt.hash(password, 12);
    const user = new User({ email, passwordHash, role });
    await user.save();

    if (role === 'student') {
      await StudentProfile.create({ userId: user._id });
    } else {
      await CompanyProfile.create({ userId: user._id });
    }

    if (role === 'company') {
      return res.status(201).json({
        message: 'Registration submitted. Your account is awaiting admin approval.',
      });
    }

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: { id: user._id, email: user.email, role: user.role, approvalStatus: user.approvalStatus },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required.' });

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return res.status(401).json({ error: 'Invalid email or password.' });

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return res.status(401).json({ error: 'Invalid email or password.' });

    if (user.role === 'company') {
      if (user.approvalStatus === 'pending')
        return res.status(403).json({ error: 'Your account is pending admin approval. Please check back later.' });
      if (user.approvalStatus === 'rejected')
        return res.status(403).json({ error: `Your account registration was rejected. Reason: ${user.rejectionReason || 'Not specified.'}` });
    }

    const token = signToken(user);
    return res.status(200).json({
      token,
      user: { id: user._id, email: user.email, role: user.role, approvalStatus: user.approvalStatus },
    });
  } catch (err) {
    next(err);
  }
};

export const logout = async (req, res, next) => {
  try {
    if (req.token) tokenBlacklist.add(req.token);
    return res.status(200).json({ message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
};

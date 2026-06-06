const SkillPassport = require('../models/SkillPassport');

/**
 * GET /api/passport/:nanoid
 * Public route — 404 if private and not owner
 */
const getPassport = async (req, res, next) => {
  try {
    const { nanoid } = req.params;
    const passport = await SkillPassport.findOne({ nanoid });

    if (!passport) {
      return res.status(404).json({ error: 'Skill Passport not found.' });
    }

    if (passport.visibility === 'private') {
      // Allow access only to authenticated owner
      if (!req.user || req.user.id !== passport.studentId.toString()) {
        return res.status(404).json({ error: 'Skill Passport not found.' });
      }
    }

    return res.status(200).json({ passport });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/passport/my
 * All passports for the authenticated student
 */
const getMyPassports = async (req, res, next) => {
  try {
    const passports = await SkillPassport.find({ studentId: req.user.id })
      .sort({ generatedAt: -1 })
      .lean();
    return res.status(200).json({ passports });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/passport/:nanoid/visibility
 * Toggle passport visibility (owner only)
 */
const toggleVisibility = async (req, res, next) => {
  try {
    const { nanoid } = req.params;
    const { visibility } = req.body;

    if (!visibility || !['public', 'private'].includes(visibility)) {
      return res.status(400).json({ error: 'visibility must be "public" or "private".' });
    }

    const passport = await SkillPassport.findOne({ nanoid });
    if (!passport) {
      return res.status(404).json({ error: 'Skill Passport not found.' });
    }

    if (passport.studentId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied. You do not own this passport.' });
    }

    passport.visibility = visibility;
    await passport.save();

    return res.status(200).json({
      message: 'Passport visibility updated.',
      visibility: passport.visibility,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getPassport, getMyPassports, toggleVisibility };

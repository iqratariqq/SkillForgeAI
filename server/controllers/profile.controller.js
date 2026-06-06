const CompanyProfile = require('../models/CompanyProfile');
const StudentProfile = require('../models/StudentProfile');

const URL_REGEX = /^https?:\/\/.+/;

/**
 * GET /api/profile/company
 */
const getCompanyProfile = async (req, res, next) => {
  try {
    const profile = await CompanyProfile.findOne({ userId: req.user.id }).populate('userId', 'email');
    if (!profile) {
      return res.status(404).json({ error: 'Company profile not found.' });
    }
    return res.status(200).json({ profile });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/profile/company
 */
const updateCompanyProfile = async (req, res, next) => {
  try {
    const { name, industry, description, website } = req.body;

    // Validate URL if provided
    if (website && !URL_REGEX.test(website)) {
      return res.status(400).json({ error: 'Website must begin with http:// or https://' });
    }

    const profile = await CompanyProfile.findOne({ userId: req.user.id });
    if (!profile) {
      return res.status(404).json({ error: 'Company profile not found.' });
    }

    if (name !== undefined) profile.name = name;
    if (industry !== undefined) profile.industry = industry;
    if (description !== undefined) profile.description = description;
    if (website !== undefined) profile.website = website || null;

    await profile.save(); // pre-save hook sets isProfileComplete

    return res.status(200).json({ message: 'Profile updated.', profile });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/profile/student
 */
const getStudentProfile = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ userId: req.user.id });
    if (!profile) {
      return res.status(404).json({ error: 'Student profile not found.' });
    }
    return res.status(200).json({ profile });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/profile/student
 */
const updateStudentProfile = async (req, res, next) => {
  try {
    const { fullName, bio, fieldOfInterest } = req.body;

    const profile = await StudentProfile.findOne({ userId: req.user.id });
    if (!profile) {
      return res.status(404).json({ error: 'Student profile not found.' });
    }

    if (fullName !== undefined) profile.fullName = fullName;
    if (bio !== undefined) profile.bio = bio;
    if (fieldOfInterest !== undefined) profile.fieldOfInterest = fieldOfInterest;

    await profile.save();

    return res.status(200).json({ message: 'Profile updated.', profile });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCompanyProfile,
  updateCompanyProfile,
  getStudentProfile,
  updateStudentProfile,
};

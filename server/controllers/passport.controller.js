import SkillPassport from '../models/SkillPassport.js';

export const getPassport = async (req, res, next) => {
  try {
    const passport = await SkillPassport.findOne({ nanoid: req.params.nanoid });
    if (!passport) return res.status(404).json({ error: 'Skill Passport not found.' });

    if (passport.visibility === 'private') {
      if (!req.user || req.user.id !== passport.studentId.toString())
        return res.status(404).json({ error: 'Skill Passport not found.' });
    }

    return res.status(200).json({ passport });
  } catch (err) { next(err); }
};

export const getMyPassports = async (req, res, next) => {
  try {
    const passports = await SkillPassport.find({ studentId: req.user.id }).sort({ generatedAt: -1 }).lean();
    return res.status(200).json({ passports });
  } catch (err) { next(err); }
};

export const toggleVisibility = async (req, res, next) => {
  try {
    const { visibility } = req.body;
    if (!['public', 'private'].includes(visibility))
      return res.status(400).json({ error: 'visibility must be "public" or "private".' });

    const passport = await SkillPassport.findOne({ nanoid: req.params.nanoid });
    if (!passport) return res.status(404).json({ error: 'Skill Passport not found.' });
    if (passport.studentId.toString() !== req.user.id)
      return res.status(403).json({ error: 'Access denied. You do not own this passport.' });

    passport.visibility = visibility;
    await passport.save();
    return res.status(200).json({ message: 'Passport visibility updated.', visibility: passport.visibility });
  } catch (err) { next(err); }
};

import User from '../models/User.js';
import CompanyProfile from '../models/CompanyProfile.js';
import Task from '../models/Task.js';
import Submission from '../models/Submission.js';

export const getStats = async (req, res, next) => {
  try {
    const [students, companies, tasks, submissions] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'company' }),
      Task.countDocuments(),
      Submission.countDocuments(),
    ]);
    const [pending, approved, rejected] = await Promise.all([
      User.countDocuments({ role: 'company', approvalStatus: 'pending' }),
      User.countDocuments({ role: 'company', approvalStatus: 'active' }),
      User.countDocuments({ role: 'company', approvalStatus: 'rejected' }),
    ]);
    return res.status(200).json({ companies: { total: companies, pending, approved, rejected }, students, tasks, submissions });
  } catch (err) { next(err); }
};

export const getCompanies = async (req, res, next) => {
  try {
    const { status = 'pending', page = 1 } = req.query;
    const limit = 50;
    const skip = (parseInt(page) - 1) * limit;
    const query = { role: 'company' };
    if (['pending', 'active', 'rejected'].includes(status)) query.approvalStatus = status;

    const [companies, total] = await Promise.all([
      User.find(query).select('email approvalStatus rejectionReason createdAt').skip(skip).limit(limit).lean(),
      User.countDocuments(query),
    ]);

    const profiles = await CompanyProfile.find({ userId: { $in: companies.map(c => c._id) } }).lean();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.userId.toString()] = p; });

    return res.status(200).json({
      companies: companies.map(c => ({ ...c, profile: profileMap[c._id.toString()] || null })),
      total, page: parseInt(page), totalPages: Math.ceil(total / limit),
    });
  } catch (err) { next(err); }
};

export const approveCompany = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'company') return res.status(404).json({ error: 'Company not found.' });
    user.approvalStatus = 'active';
    user.rejectionReason = null;
    await user.save();
    return res.status(200).json({ message: 'Company approved successfully.', company: { id: user._id, email: user.email, approvalStatus: user.approvalStatus } });
  } catch (err) { next(err); }
};

export const rejectCompany = async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason || reason.trim().length === 0) return res.status(400).json({ error: 'A rejection reason is required.' });
    if (reason.length > 500) return res.status(400).json({ error: 'Rejection reason must be 500 characters or fewer.' });

    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'company') return res.status(404).json({ error: 'Company not found.' });
    user.approvalStatus = 'rejected';
    user.rejectionReason = reason.trim();
    await user.save();
    return res.status(200).json({ message: 'Company rejected.', company: { id: user._id, email: user.email, approvalStatus: user.approvalStatus, rejectionReason: user.rejectionReason } });
  } catch (err) { next(err); }
};

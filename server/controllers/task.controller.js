import Task from '../models/Task.js';
import CompanyProfile from '../models/CompanyProfile.js';

const CATEGORIES = [
  'Web Development', 'Mobile Development', 'Data Science', 'Design',
  'Teaching', 'Marketing', 'Writing', 'Finance', 'Engineering', 'Other',
];

const validateRubric = (rubric) => {
  if (!rubric || !Array.isArray(rubric) || rubric.length < 1 || rubric.length > 10)
    return 'Rubric must have between 1 and 10 criteria.';
  const weightSum = rubric.reduce((s, c) => s + (c.weight || 0), 0);
  if (weightSum !== 100)
    return `Rubric criterion weights must sum to 100. Current sum: ${weightSum}.`;
  return null;
};

export const createTask = async (req, res, next) => {
  try {
    const { title, description, category, submissionType, registrationDeadline, submissionDeadline, rubric } = req.body;

    if (!title || !description || !category || !submissionType || !registrationDeadline || !submissionDeadline)
      return res.status(400).json({ error: 'All required fields must be provided.' });
    if (!CATEGORIES.includes(category))
      return res.status(400).json({ error: `Category must be one of: ${CATEGORIES.join(', ')}` });
    if (!['text', 'file', 'both'].includes(submissionType))
      return res.status(400).json({ error: 'submissionType must be text, file, or both.' });

    const regDeadline = new Date(registrationDeadline);
    const subDeadline = new Date(submissionDeadline);
    const now = new Date();

    if (isNaN(regDeadline.getTime()) || isNaN(subDeadline.getTime()))
      return res.status(400).json({ error: 'Invalid deadline date format.' });
    if (regDeadline <= now)
      return res.status(400).json({ error: 'Registration deadline must be in the future.' });
    if (subDeadline <= regDeadline)
      return res.status(400).json({ error: 'Submission deadline must be after registration deadline.' });

    const rubricError = validateRubric(rubric);
    if (rubricError) return res.status(400).json({ error: rubricError });

    const task = await Task.create({
      companyId: req.user.id, title, description, category, submissionType,
      registrationDeadline: regDeadline, submissionDeadline: subDeadline, rubric, status: 'Draft',
    });
    return res.status(201).json({ message: 'Task saved as draft.', task });
  } catch (err) { next(err); }
};

export const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, companyId: req.user.id });
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    if (task.status !== 'Draft') return res.status(400).json({ error: 'Only Draft tasks can be edited.' });

    const { title, description, category, submissionType, registrationDeadline, submissionDeadline, rubric } = req.body;

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (category !== undefined) {
      if (!CATEGORIES.includes(category)) return res.status(400).json({ error: `Category must be one of: ${CATEGORIES.join(', ')}` });
      task.category = category;
    }
    if (submissionType !== undefined) task.submissionType = submissionType;
    if (registrationDeadline !== undefined) task.registrationDeadline = new Date(registrationDeadline);
    if (submissionDeadline !== undefined) task.submissionDeadline = new Date(submissionDeadline);
    if (rubric !== undefined) {
      const rubricError = validateRubric(rubric);
      if (rubricError) return res.status(400).json({ error: rubricError });
      task.rubric = rubric;
    }

    await task.save();
    return res.status(200).json({ message: 'Task updated.', task });
  } catch (err) { next(err); }
};

export const publishTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, companyId: req.user.id });
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    if (task.status !== 'Draft') return res.status(400).json({ error: 'Only Draft tasks can be published.' });

    const profile = await CompanyProfile.findOne({ userId: req.user.id });
    if (!profile || !profile.isProfileComplete)
      return res.status(400).json({ error: 'Complete your company profile (name, industry, description) before publishing.' });

    task.status = 'Open';
    await task.save();
    return res.status(200).json({ message: 'Task published successfully.', task });
  } catch (err) { next(err); }
};

export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, companyId: req.user.id });
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    if (task.status !== 'Draft') return res.status(400).json({ error: 'Only Draft tasks can be deleted.' });
    await task.deleteOne();
    return res.status(200).json({ message: 'Task deleted successfully.' });
  } catch (err) { next(err); }
};

export const getCompanyTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find({ companyId: req.user.id }).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ tasks });
  } catch (err) { next(err); }
};

export const getCompanyDrafts = async (req, res, next) => {
  try {
    const tasks = await Task.find({ companyId: req.user.id, status: 'Draft' }).sort({ updatedAt: -1 }).lean();
    return res.status(200).json({ tasks });
  } catch (err) { next(err); }
};

export const getTasks = async (req, res, next) => {
  try {
    const { category, page = 1 } = req.query;
    const limit = 12;
    const skip = (parseInt(page) - 1) * limit;
    const query = { status: 'Open' };
    if (category && CATEGORIES.includes(category)) query.category = category;

    const [tasks, total] = await Promise.all([
      Task.find(query).populate('companyId', 'email').sort({ registrationDeadline: 1 }).skip(skip).limit(limit).lean(),
      Task.countDocuments(query),
    ]);

    const companyIds = tasks.map(t => t.companyId?._id || t.companyId);
    const profiles = await CompanyProfile.find({ userId: { $in: companyIds } }).select('userId name logoUrl').lean();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.userId.toString()] = p; });

    const enriched = tasks.map(t => {
      const cid = (t.companyId?._id || t.companyId)?.toString();
      const p = profileMap[cid] || {};
      return { ...t, company: { name: p.name || null, logoUrl: p.logoUrl || null } };
    });

    return res.status(200).json({ tasks: enriched, total, page: parseInt(page), totalPages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
};

export const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id).populate('companyId', 'email').lean();
    if (!task) return res.status(404).json({ error: 'Task not found.' });

    const cid = (task.companyId?._id || task.companyId)?.toString();
    const profile = await CompanyProfile.findOne({ userId: cid }).select('name logoUrl').lean();

    const result = {
      ...task,
      company: { name: profile?.name || null, logoUrl: profile?.logoUrl || null },
    };

    // Hide weights from students
    if (req.user?.role === 'student') {
      result.rubric = result.rubric.map(({ name, description, _id }) => ({ name, description, _id }));
    }

    return res.status(200).json({ task: result });
  } catch (err) { next(err); }
};

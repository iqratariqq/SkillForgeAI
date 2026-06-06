const Task = require('../models/Task');
const CompanyProfile = require('../models/CompanyProfile');

const CATEGORIES = [
  'Web Development',
  'Mobile Development',
  'Data Science',
  'Design',
  'Teaching',
  'Marketing',
  'Writing',
  'Finance',
  'Engineering',
  'Other',
];

/**
 * POST /api/tasks
 * Create a new task as Draft
 */
const createTask = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      submissionType,
      registrationDeadline,
      submissionDeadline,
      rubric,
    } = req.body;

    // Required field validation
    if (!title || !description || !category || !submissionType || !registrationDeadline || !submissionDeadline) {
      return res.status(400).json({ error: 'All required fields must be provided.' });
    }

    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `Category must be one of: ${CATEGORIES.join(', ')}` });
    }

    if (!['text', 'file', 'both'].includes(submissionType)) {
      return res.status(400).json({ error: 'submissionType must be text, file, or both.' });
    }

    const regDeadline = new Date(registrationDeadline);
    const subDeadline = new Date(submissionDeadline);
    const now = new Date();

    if (isNaN(regDeadline.getTime()) || isNaN(subDeadline.getTime())) {
      return res.status(400).json({ error: 'Invalid deadline date format.' });
    }
    if (regDeadline <= now) {
      return res.status(400).json({ error: 'Registration deadline must be in the future.' });
    }
    if (subDeadline <= regDeadline) {
      return res.status(400).json({ error: 'Submission deadline must be after registration deadline.' });
    }

    // Rubric validation
    if (!rubric || !Array.isArray(rubric) || rubric.length < 1 || rubric.length > 10) {
      return res.status(400).json({ error: 'Rubric must have between 1 and 10 criteria.' });
    }
    const weightSum = rubric.reduce((sum, c) => sum + (c.weight || 0), 0);
    if (weightSum !== 100) {
      return res.status(400).json({ error: `Rubric criterion weights must sum to 100. Current sum: ${weightSum}.` });
    }

    const task = new Task({
      companyId: req.user.id,
      title,
      description,
      category,
      submissionType,
      registrationDeadline: regDeadline,
      submissionDeadline: subDeadline,
      rubric,
      status: 'Draft',
    });

    await task.save();
    return res.status(201).json({ message: 'Task saved as draft.', task });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/tasks/:id
 * Update a Draft task
 */
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, companyId: req.user.id });
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    if (task.status !== 'Draft') {
      return res.status(400).json({ error: 'Only Draft tasks can be edited.' });
    }

    const {
      title,
      description,
      category,
      submissionType,
      registrationDeadline,
      submissionDeadline,
      rubric,
    } = req.body;

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (category !== undefined) {
      if (!CATEGORIES.includes(category)) {
        return res.status(400).json({ error: `Category must be one of: ${CATEGORIES.join(', ')}` });
      }
      task.category = category;
    }
    if (submissionType !== undefined) task.submissionType = submissionType;

    if (registrationDeadline !== undefined) {
      const regDeadline = new Date(registrationDeadline);
      if (isNaN(regDeadline.getTime())) {
        return res.status(400).json({ error: 'Invalid registrationDeadline format.' });
      }
      task.registrationDeadline = regDeadline;
    }
    if (submissionDeadline !== undefined) {
      const subDeadline = new Date(submissionDeadline);
      if (isNaN(subDeadline.getTime())) {
        return res.status(400).json({ error: 'Invalid submissionDeadline format.' });
      }
      task.submissionDeadline = subDeadline;
    }

    if (rubric !== undefined) {
      if (!Array.isArray(rubric) || rubric.length < 1 || rubric.length > 10) {
        return res.status(400).json({ error: 'Rubric must have between 1 and 10 criteria.' });
      }
      const weightSum = rubric.reduce((sum, c) => sum + (c.weight || 0), 0);
      if (weightSum !== 100) {
        return res.status(400).json({ error: `Rubric criterion weights must sum to 100. Current sum: ${weightSum}.` });
      }
      task.rubric = rubric;
    }

    await task.save();
    return res.status(200).json({ message: 'Task updated.', task });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/tasks/:id/publish
 * Publish a Draft task → Open
 */
const publishTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, companyId: req.user.id });
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    if (task.status !== 'Draft') {
      return res.status(400).json({ error: 'Only Draft tasks can be published.' });
    }

    // Check company profile is complete
    const profile = await CompanyProfile.findOne({ userId: req.user.id });
    if (!profile || !profile.isProfileComplete) {
      return res.status(400).json({
        error: 'Your company profile must be complete (name, industry, description) before publishing a task.',
      });
    }

    task.status = 'Open';
    await task.save();
    return res.status(200).json({ message: 'Task published successfully.', task });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/tasks/:id
 * Delete a Draft task
 */
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, companyId: req.user.id });
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    if (task.status !== 'Draft') {
      return res.status(400).json({ error: 'Only Draft tasks can be deleted.' });
    }

    await task.deleteOne();
    return res.status(200).json({ message: 'Task deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/company/tasks
 * Get all tasks for the authenticated company
 */
const getCompanyTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find({ companyId: req.user.id }).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ tasks });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/company/tasks/drafts
 * Get only Draft tasks for the authenticated company
 */
const getCompanyDrafts = async (req, res, next) => {
  try {
    const tasks = await Task.find({ companyId: req.user.id, status: 'Draft' })
      .sort({ updatedAt: -1 })
      .lean();
    return res.status(200).json({ tasks });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/tasks
 * Public list of Open tasks, with optional category filter and pagination
 */
const getTasks = async (req, res, next) => {
  try {
    const { category, page = 1 } = req.query;
    const limit = 12;
    const skip = (parseInt(page) - 1) * limit;

    const query = { status: 'Open' };
    if (category && CATEGORIES.includes(category)) {
      query.category = category;
    }

    const [tasks, total] = await Promise.all([
      Task.find(query)
        .populate('companyId', 'email')
        .sort({ registrationDeadline: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Task.countDocuments(query),
    ]);

    // Enrich with company profile name/logo
    const CompanyProfile = require('../models/CompanyProfile');
    const companyIds = tasks.map((t) => t.companyId._id || t.companyId);
    const profiles = await CompanyProfile.find({ userId: { $in: companyIds } })
      .select('userId name logoUrl')
      .lean();
    const profileMap = {};
    profiles.forEach((p) => {
      profileMap[p.userId.toString()] = p;
    });

    const enriched = tasks.map((t) => {
      const cid = (t.companyId._id || t.companyId).toString();
      const profile = profileMap[cid] || {};
      return {
        ...t,
        company: {
          name: profile.name || null,
          logoUrl: profile.logoUrl || null,
        },
      };
    });

    return res.status(200).json({
      tasks: enriched,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/tasks/:id
 * Task detail — students see criteria names but no weights
 */
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id).populate('companyId', 'email').lean();
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    // Enrich company info
    const CompanyProfile = require('../models/CompanyProfile');
    const cid = (task.companyId._id || task.companyId).toString();
    const profile = await CompanyProfile.findOne({ userId: cid }).select('name logoUrl').lean();

    const result = {
      ...task,
      company: {
        name: profile ? profile.name : null,
        logoUrl: profile ? profile.logoUrl : null,
      },
    };

    // Strip rubric weights for students
    if (req.user && req.user.role === 'student') {
      result.rubric = result.rubric.map(({ name, description, _id }) => ({ name, description, _id }));
    }

    return res.status(200).json({ task: result });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createTask,
  updateTask,
  publishTask,
  deleteTask,
  getCompanyTasks,
  getCompanyDrafts,
  getTasks,
  getTaskById,
};

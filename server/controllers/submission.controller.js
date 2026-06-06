const Submission = require('../models/Submission');
const Registration = require('../models/Registration');
const Task = require('../models/Task');
const SkillPassport = require('../models/SkillPassport');
const StudentProfile = require('../models/StudentProfile');

/**
 * POST /api/submissions
 * Submit a solution for a registered task
 */
const submit = async (req, res, next) => {
  try {
    const { taskId, textContent } = req.body;

    if (!taskId) {
      return res.status(400).json({ error: 'taskId is required.' });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    // Check task is in submission window
    if (task.status !== 'In Progress') {
      return res.status(400).json({
        error: 'This task is not currently accepting submissions. The submission window is not open.',
      });
    }

    const now = new Date();
    if (task.submissionDeadline < now) {
      return res.status(400).json({ error: 'The submission deadline for this task has passed.' });
    }

    // Check student is registered
    const registration = await Registration.findOne({ studentId: req.user.id, taskId });
    if (!registration) {
      return res.status(403).json({ error: 'You must register for this task before submitting.' });
    }

    // Check no existing submission
    const existing = await Submission.findOne({ studentId: req.user.id, taskId });
    if (existing) {
      return res.status(409).json({ error: 'You have already submitted a solution for this task.' });
    }

    // Validate content matches submission type
    if (task.submissionType === 'text' && (!textContent || textContent.trim().length === 0)) {
      return res.status(400).json({ error: 'This task requires a text submission.' });
    }
    if (task.submissionType === 'file') {
      return res.status(400).json({ error: 'File submissions are not supported yet. Please use a text submission task.' });
    }

    if (textContent && textContent.length > 10000) {
      return res.status(400).json({ error: 'Text content must be 10,000 characters or fewer.' });
    }

    const submission = await Submission.create({
      studentId: req.user.id,
      taskId,
      textContent: textContent || null,
      evaluationStatus: 'pending',
    });

    return res.status(201).json({ message: 'Submission received.', submission });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/submissions/task/:taskId/leaderboard
 * Top 10 passports for a completed task
 */
const getTaskLeaderboard = async (req, res, next) => {
  try {
    const { taskId } = req.params;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    if (task.companyId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied. This task belongs to another company.' });
    }
    if (task.status !== 'Completed') {
      return res.status(400).json({ error: 'Leaderboard is only available for completed tasks.' });
    }

    // Find all passports for this task ordered by weightedScore DESC, submittedAt ASC on tie
    const passports = await SkillPassport.find({ taskId })
      .sort({ weightedScore: -1 })
      .limit(10)
      .lean();

    const leaderboard = passports.map((p, i) => ({
      rank: i + 1,
      student: { name: p.snapshot.studentName || 'Unknown' },
      weightedScore: Math.round(p.weightedScore * 100) / 100,
      passportUrl: `/passport/${p.nanoid}`,
      nanoid: p.nanoid,
    }));

    return res.status(200).json({ leaderboard });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/submissions/task/:taskId/stats
 * Registration and submission counts for a task
 */
const getTaskStats = async (req, res, next) => {
  try {
    const { taskId } = req.params;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    if (task.companyId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied. This task belongs to another company.' });
    }

    const [registrations, submissions, evaluated] = await Promise.all([
      Registration.countDocuments({ taskId }),
      Submission.countDocuments({ taskId }),
      Submission.countDocuments({ taskId, evaluationStatus: 'completed' }),
    ]);

    return res.status(200).json({ stats: { registrations, submissions, evaluated } });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/submissions/task/:taskId
 * All submissions for a completed task (paginated)
 */
const getTaskSubmissions = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { page = 1 } = req.query;
    const limit = 20;
    const skip = (parseInt(page) - 1) * limit;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    if (task.companyId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied. This task belongs to another company.' });
    }
    if (task.status !== 'Completed') {
      return res.status(400).json({ error: 'Submission list is only available for completed tasks.' });
    }

    const [submissions, total] = await Promise.all([
      Submission.find({ taskId })
        .populate('studentId', 'email')
        .skip(skip)
        .limit(limit)
        .lean(),
      Submission.countDocuments({ taskId }),
    ]);

    // Enrich with passport data
    const submissionIds = submissions.map((s) => s._id);
    const passports = await SkillPassport.find({ submissionId: { $in: submissionIds } })
      .select('submissionId weightedScore criterionResults feedback snapshot nanoid')
      .lean();
    const passportMap = {};
    passports.forEach((p) => {
      passportMap[p.submissionId.toString()] = p;
    });

    const result = submissions.map((s) => {
      const passport = passportMap[s._id.toString()];
      const studentProfile = null; // Could enrich from StudentProfile if needed

      return {
        id: s._id,
        student: {
          email: s.studentId ? s.studentId.email : null,
          name: passport ? passport.snapshot.studentName : null,
        },
        submittedAt: s.submittedAt,
        evaluationStatus: s.evaluationStatus,
        evaluationFailureReason: s.evaluationFailureReason,
        weightedScore: passport ? Math.round(passport.weightedScore * 100) / 100 : null,
        criterionScores: passport ? passport.criterionResults : null,
        feedback: passport ? passport.feedback : null,
        passportUrl: passport ? `/passport/${passport.nanoid}` : null,
      };
    });

    // Sort by weighted score descending
    result.sort((a, b) => (b.weightedScore || 0) - (a.weightedScore || 0));

    return res.status(200).json({
      submissions: result,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { submit, getTaskLeaderboard, getTaskStats, getTaskSubmissions };

const Registration = require('../models/Registration');
const Task = require('../models/Task');
const Submission = require('../models/Submission');
const SkillPassport = require('../models/SkillPassport');

/**
 * POST /api/registrations
 * Register a student for a task
 */
const register = async (req, res, next) => {
  try {
    const { taskId } = req.body;
    if (!taskId) {
      return res.status(400).json({ error: 'taskId is required.' });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    if (task.status !== 'Open') {
      return res.status(400).json({ error: 'This task is not open for registration.' });
    }

    const now = new Date();
    if (task.registrationDeadline < now) {
      return res.status(400).json({ error: 'The registration deadline for this task has passed.' });
    }

    // Check for existing registration
    const existing = await Registration.findOne({ studentId: req.user.id, taskId });
    if (existing) {
      return res.status(409).json({ error: 'You are already registered for this task.' });
    }

    const registration = await Registration.create({
      studentId: req.user.id,
      taskId,
    });

    return res.status(201).json({ message: 'Successfully registered for the task.', registration });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/registrations/my
 * Get all registrations for the authenticated student
 */
const getMyRegistrations = async (req, res, next) => {
  try {
    const registrations = await Registration.find({ studentId: req.user.id })
      .populate({
        path: 'taskId',
        select: 'title status category submissionDeadline',
        populate: {
          path: 'companyId',
          select: 'email',
        },
      })
      .sort({ registeredAt: -1 })
      .lean();

    // Enrich with submission status and passport nanoid
    const taskIds = registrations.map((r) => r.taskId._id || r.taskId);

    const [submissions, passports] = await Promise.all([
      Submission.find({ studentId: req.user.id, taskId: { $in: taskIds } })
        .select('taskId evaluationStatus')
        .lean(),
      SkillPassport.find({ studentId: req.user.id, taskId: { $in: taskIds } })
        .select('taskId nanoid')
        .lean(),
    ]);

    const submissionMap = {};
    submissions.forEach((s) => {
      submissionMap[s.taskId.toString()] = s;
    });

    const passportMap = {};
    passports.forEach((p) => {
      passportMap[p.taskId.toString()] = p;
    });

    const result = registrations.map((reg) => {
      const tid = (reg.taskId._id || reg.taskId).toString();
      const submission = submissionMap[tid];
      const passport = passportMap[tid];

      let submissionStatus = 'Not Submitted';
      if (submission) {
        if (submission.evaluationStatus === 'pending') submissionStatus = 'Submitted';
        else if (submission.evaluationStatus === 'evaluating') submissionStatus = 'Evaluating';
        else if (submission.evaluationStatus === 'completed') submissionStatus = 'Evaluated';
        else if (submission.evaluationStatus === 'failed') submissionStatus = 'Evaluation Failed';
      }

      return {
        registration: {
          _id: reg._id,
          registeredAt: reg.registeredAt,
        },
        task: reg.taskId,
        submissionStatus,
        passportUrl: passport ? `/passport/${passport.nanoid}` : null,
        passportNanoid: passport ? passport.nanoid : null,
      };
    });

    return res.status(200).json({ registrations: result });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, getMyRegistrations };

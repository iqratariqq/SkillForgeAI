import Registration from '../models/Registration.js';
import Task from '../models/Task.js';
import Submission from '../models/Submission.js';
import SkillPassport from '../models/SkillPassport.js';

export const register = async (req, res, next) => {
  try {
    const { taskId } = req.body;
    if (!taskId) return res.status(400).json({ error: 'taskId is required.' });

    const task = await Task.findById(taskId);
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    if (task.status !== 'Open') return res.status(400).json({ error: 'This task is not open for registration.' });
    if (task.registrationDeadline < new Date())
      return res.status(400).json({ error: 'The registration deadline for this task has passed.' });

    const existing = await Registration.findOne({ studentId: req.user.id, taskId });
    if (existing) return res.status(409).json({ error: 'You are already registered for this task.' });

    const registration = await Registration.create({ studentId: req.user.id, taskId });
    return res.status(201).json({ message: 'Successfully registered for the task.', registration });
  } catch (err) { next(err); }
};

export const getMyRegistrations = async (req, res, next) => {
  try {
    const registrations = await Registration.find({ studentId: req.user.id })
      .populate({ path: 'taskId', select: 'title status category submissionDeadline registrationDeadline companyId', populate: { path: 'companyId', select: 'email' } })
      .sort({ registeredAt: -1 })
      .lean();

    const taskIds = registrations.map(r => r.taskId?._id || r.taskId);

    const [submissions, passports] = await Promise.all([
      Submission.find({ studentId: req.user.id, taskId: { $in: taskIds } }).select('taskId evaluationStatus').lean(),
      SkillPassport.find({ studentId: req.user.id, taskId: { $in: taskIds } }).select('taskId nanoid').lean(),
    ]);

    const submissionMap = {};
    submissions.forEach(s => { submissionMap[s.taskId.toString()] = s; });
    const passportMap = {};
    passports.forEach(p => { passportMap[p.taskId.toString()] = p; });

    const result = registrations.map(reg => {
      const tid = (reg.taskId?._id || reg.taskId)?.toString();
      const submission = submissionMap[tid];
      const passport = passportMap[tid];

      let submissionStatus = 'Not Submitted';
      if (submission) {
        const map = { pending: 'Submitted', evaluating: 'Evaluating', completed: 'Evaluated', failed: 'Evaluation Failed' };
        submissionStatus = map[submission.evaluationStatus] || 'Submitted';
      }

      return {
        registration: { _id: reg._id, registeredAt: reg.registeredAt },
        task: reg.taskId,
        submissionStatus,
        passportUrl: passport ? `/passport/${passport.nanoid}` : null,
        passportNanoid: passport ? passport.nanoid : null,
      };
    });

    return res.status(200).json({ registrations: result });
  } catch (err) { next(err); }
};

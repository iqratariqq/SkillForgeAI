import cron from 'node-cron';
import Task from '../models/Task.js';
import Submission from '../models/Submission.js';
import { evaluateTask } from '../services/evaluator.service.js';

const runTransitions = async () => {
  const now = new Date();
  try {
    // 1. Open → In Progress
    const openTasks = await Task.find({ status: 'Open', registrationDeadline: { $lt: now } });
    for (const task of openTasks) {
      task.status = 'In Progress';
      await task.save();
      console.log(`[Scheduler] ${task.title}: Open → In Progress`);
    }

    // 2. In Progress → Evaluating or Completed
    const inProgressTasks = await Task.find({ status: 'In Progress', submissionDeadline: { $lt: now } });
    for (const task of inProgressTasks) {
      const count = await Submission.countDocuments({ taskId: task._id });
      if (count === 0) {
        task.status = 'Completed';
        await task.save();
        console.log(`[Scheduler] ${task.title}: In Progress → Completed (no submissions)`);
      } else {
        task.status = 'Evaluating';
        await task.save();
        console.log(`[Scheduler] ${task.title}: In Progress → Evaluating`);
        evaluateTask(task._id.toString()).catch(err =>
          console.error(`[Scheduler] evaluateTask failed for ${task._id}:`, err.message)
        );
      }
    }

    // 3. Safety net: Evaluating tasks where all submissions are resolved
    const evaluatingTasks = await Task.find({ status: 'Evaluating' });
    for (const task of evaluatingTasks) {
      const pending = await Submission.countDocuments({
        taskId: task._id,
        evaluationStatus: { $in: ['pending', 'evaluating'] },
      });
      if (pending === 0) {
        task.status = 'Completed';
        await task.save();
        console.log(`[Scheduler] ${task.title}: Evaluating → Completed (safety net)`);
      }
    }
  } catch (err) {
    console.error('[Scheduler] Error during transitions:', err.message);
  }
};

export const catchUpTransitions = async () => {
  console.log('[Scheduler] Running catch-up on startup...');
  await runTransitions();
  console.log('[Scheduler] Catch-up complete.');
};

export const startScheduler = () => {
  cron.schedule('* * * * *', runTransitions);
  console.log('[Scheduler] Cron started (every minute).');
};

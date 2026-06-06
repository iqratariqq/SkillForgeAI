const cron = require('node-cron');
const Task = require('../models/Task');
const Submission = require('../models/Submission');
const { evaluateTask } = require('../services/evaluator.service');

/**
 * Run all deadline-based task transitions.
 * Called on startup (catch-up) and every minute via cron.
 */
const runTransitions = async () => {
  const now = new Date();

  try {
    // 1. Open → In Progress: registration deadline has passed
    const openTasks = await Task.find({
      status: 'Open',
      registrationDeadline: { $lt: now },
    });

    for (const task of openTasks) {
      task.status = 'In Progress';
      await task.save();
      console.log(`[Scheduler] Task ${task._id} (${task.title}): Open → In Progress`);
    }

    // 2. In Progress → Evaluating: submission deadline has passed
    const inProgressTasks = await Task.find({
      status: 'In Progress',
      submissionDeadline: { $lt: now },
    });

    for (const task of inProgressTasks) {
      const submissionCount = await Submission.countDocuments({ taskId: task._id });

      if (submissionCount === 0) {
        // No submissions — jump directly to Completed
        task.status = 'Completed';
        await task.save();
        console.log(`[Scheduler] Task ${task._id} (${task.title}): In Progress → Completed (no submissions)`);
      } else {
        // Has submissions — move to Evaluating and trigger AI evaluation
        task.status = 'Evaluating';
        await task.save();
        console.log(`[Scheduler] Task ${task._id} (${task.title}): In Progress → Evaluating`);

        // Trigger evaluation asynchronously — don't await to avoid blocking scheduler
        evaluateTask(task._id.toString()).catch((err) => {
          console.error(`[Scheduler] evaluateTask failed for task ${task._id}:`, err.message);
        });
      }
    }

    // 3. Evaluating tasks: check if all submissions are resolved (completed or failed)
    // evaluateTask already handles setting status to Completed after processing all submissions.
    // This is a safety net for tasks stuck in Evaluating with all submissions already resolved.
    const evaluatingTasks = await Task.find({ status: 'Evaluating' });
    for (const task of evaluatingTasks) {
      const pendingOrEvaluating = await Submission.countDocuments({
        taskId: task._id,
        evaluationStatus: { $in: ['pending', 'evaluating'] },
      });
      if (pendingOrEvaluating === 0) {
        task.status = 'Completed';
        await task.save();
        console.log(`[Scheduler] Task ${task._id} (${task.title}): Evaluating → Completed (all resolved, safety net)`);
      }
    }
  } catch (err) {
    console.error('[Scheduler] Error during transition run:', err.message);
  }
};

/**
 * Run catch-up transitions on server restart.
 * Ensures no transitions are permanently missed during downtime.
 */
const catchUpTransitions = async () => {
  console.log('[Scheduler] Running catch-up transitions on startup...');
  await runTransitions();
  console.log('[Scheduler] Catch-up transitions complete.');
};

/**
 * Start the cron scheduler — runs every minute.
 */
const startScheduler = () => {
  cron.schedule('* * * * *', async () => {
    await runTransitions();
  });
  console.log('[Scheduler] Task scheduler started (every minute).');
};

module.exports = { startScheduler, catchUpTransitions };

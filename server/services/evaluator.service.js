import Task from '../models/Task.js';
import Submission from '../models/Submission.js';
import StudentProfile from '../models/StudentProfile.js';
import CompanyProfile from '../models/CompanyProfile.js';
import GroqProvider from './ai/GroqProvider.js';
import { createPassport } from './passport.service.js';

const aiProvider = new GroqProvider();

/**
 * Evaluate all pending submissions for a given task.
 * Processes sequentially to avoid OpenAI rate limits.
 */
export const evaluateTask = async (taskId) => {
  let task;
  try {
    task = await Task.findById(taskId);
    if (!task) { console.error(`[Evaluator] Task ${taskId} not found.`); return; }
  } catch (err) {
    console.error(`[Evaluator] Error fetching task ${taskId}:`, err.message);
    return;
  }

  const companyProfile = await CompanyProfile.findOne({ userId: task.companyId }).catch(() => null);
  const submissions = await Submission.find({ taskId, evaluationStatus: 'pending' });
  console.log(`[Evaluator] Found ${submissions.length} pending submissions for task ${taskId}.`);

  for (const submission of submissions) {
    try {
      submission.evaluationStatus = 'evaluating';
      await submission.save();

      const studentProfile = await StudentProfile.findOne({ userId: submission.studentId }).catch(() => null);

      const hasText = submission.textContent && submission.textContent.trim().length > 0;
      const hasFile = submission.fileUrl;

      if (!hasText && !hasFile) {
        submission.evaluationStatus = 'failed';
        submission.evaluationFailureReason = 'empty submission';
        await submission.save();
        console.warn(`[Evaluator] Submission ${submission._id} skipped — empty.`);
        continue;
      }

      const textContent = submission.textContent || submission.extractedText || null;
      const imageUrl = ['png', 'jpg'].includes(submission.fileType) ? submission.fileUrl : null;

      const evaluationResult = await aiProvider.evaluate({
        taskDescription: task.description,
        rubric: task.rubric,
        textContent,
        imageUrl,
      });

      for (const cs of evaluationResult.criterionScores) {
        if (typeof cs.score !== 'number' || cs.score < 0 || cs.score > 10)
          throw new Error(`Score out of range for criterion "${cs.criterionName}": ${cs.score}`);
      }

      await createPassport(submission, task, evaluationResult, studentProfile, companyProfile);

      submission.evaluationStatus = 'completed';
      submission.evaluationFailureReason = null;
      await submission.save();
      console.log(`[Evaluator] Submission ${submission._id} evaluated successfully.`);
    } catch (err) {
      console.error(`[Evaluator] Error evaluating submission ${submission._id}:`, err.message);
      submission.evaluationStatus = 'failed';
      submission.evaluationFailureReason = err.message.slice(0, 500);
      submission.retryCount = (submission.retryCount || 0) + 1;
      try { await submission.save(); } catch (e) {
        console.error(`[Evaluator] Failed to save failure for ${submission._id}:`, e.message);
      }
    }
  }

  try {
    const updatedTask = await Task.findById(taskId);
    if (updatedTask && updatedTask.status === 'Evaluating') {
      updatedTask.status = 'Completed';
      await updatedTask.save();
      console.log(`[Evaluator] Task ${taskId} → Completed.`);
    }
  } catch (err) {
    console.error(`[Evaluator] Failed to mark task ${taskId} as Completed:`, err.message);
  }
};

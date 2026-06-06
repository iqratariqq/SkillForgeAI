const Task = require('../models/Task');
const Submission = require('../models/Submission');
const StudentProfile = require('../models/StudentProfile');
const CompanyProfile = require('../models/CompanyProfile');
const OpenAIProvider = require('./ai/OpenAIProvider');
const passportService = require('./passport.service');

const aiProvider = new OpenAIProvider();

/**
 * Evaluate all pending submissions for a given task.
 * Processes submissions sequentially to avoid rate limiting.
 *
 * @param {string} taskId - The MongoDB ObjectId string of the task
 */
const evaluateTask = async (taskId) => {
  let task;
  try {
    task = await Task.findById(taskId);
    if (!task) {
      console.error(`[Evaluator] Task ${taskId} not found.`);
      return;
    }
  } catch (err) {
    console.error(`[Evaluator] Error fetching task ${taskId}:`, err.message);
    return;
  }

  const companyProfile = await CompanyProfile.findOne({ userId: task.companyId }).catch(() => null);

  // Find all pending submissions for this task
  const submissions = await Submission.find({ taskId, evaluationStatus: 'pending' });
  console.log(`[Evaluator] Found ${submissions.length} pending submissions for task ${taskId}.`);

  for (const submission of submissions) {
    try {
      // Mark as evaluating
      submission.evaluationStatus = 'evaluating';
      await submission.save();

      // Fetch student profile for passport snapshot
      const studentProfile = await StudentProfile.findOne({ userId: submission.studentId }).catch(() => null);

      // Check for empty submission
      const hasText = submission.textContent && submission.textContent.trim().length > 0;
      const hasFile = submission.fileUrl;

      if (!hasText && !hasFile) {
        submission.evaluationStatus = 'failed';
        submission.evaluationFailureReason = 'empty submission';
        await submission.save();
        console.warn(`[Evaluator] Submission ${submission._id} skipped — empty submission.`);
        continue;
      }

      // Build content for evaluation
      const textContent = submission.textContent || submission.extractedText || null;
      const imageUrl = ['png', 'jpg'].includes(submission.fileType) ? submission.fileUrl : null;

      // Call AI provider
      const evaluationResult = await aiProvider.evaluate({
        taskDescription: task.description,
        rubric: task.rubric,
        textContent,
        imageUrl,
      });

      // Validate scores
      for (const cs of evaluationResult.criterionScores) {
        if (typeof cs.score !== 'number' || cs.score < 0 || cs.score > 10) {
          throw new Error(`Score out of range (0-10) for criterion "${cs.criterionName}": ${cs.score}`);
        }
      }

      // Create passport
      await passportService.createPassport(
        submission,
        task,
        evaluationResult,
        studentProfile,
        companyProfile
      );

      // Mark submission as completed
      submission.evaluationStatus = 'completed';
      submission.evaluationFailureReason = null;
      await submission.save();

      console.log(`[Evaluator] Submission ${submission._id} evaluated successfully.`);
    } catch (err) {
      // On error: mark as failed immediately (hackathon mode — no retry loop)
      console.error(`[Evaluator] Error evaluating submission ${submission._id}:`, err.message);
      submission.evaluationStatus = 'failed';
      submission.evaluationFailureReason = err.message.slice(0, 500);
      submission.retryCount = (submission.retryCount || 0) + 1;

      try {
        await submission.save();
      } catch (saveErr) {
        console.error(`[Evaluator] Failed to save failure status for submission ${submission._id}:`, saveErr.message);
      }
    }
  }

  // After processing all submissions, mark task as Completed
  try {
    const updatedTask = await Task.findById(taskId);
    if (updatedTask && updatedTask.status === 'Evaluating') {
      updatedTask.status = 'Completed';
      await updatedTask.save();
      console.log(`[Evaluator] Task ${taskId} marked as Completed.`);
    }
  } catch (err) {
    console.error(`[Evaluator] Failed to mark task ${taskId} as Completed:`, err.message);
  }
};

module.exports = { evaluateTask };

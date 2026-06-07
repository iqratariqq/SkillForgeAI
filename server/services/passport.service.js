import { nanoid } from 'nanoid';
import SkillPassport from '../models/SkillPassport.js';

/**
 * Create a SkillPassport for a completed evaluation.
 */
export const createPassport = async (submission, task, evaluationResult, studentProfile, companyProfile) => {
  const { criterionScores, feedback } = evaluationResult;

  // Weighted score stored as full-precision float
  const weightedScore = task.rubric.reduce((total, criterion) => {
    const match = criterionScores.find(cs => cs.criterionName === criterion.name);
    return total + (match ? match.score : 0) * (criterion.weight / 100);
  }, 0);

  const snapshot = {
    studentName: studentProfile?.fullName || null,
    taskTitle: task.title,
    companyName: companyProfile?.name || null,
    taskCategory: task.category,
    submissionDate: submission.submittedAt,
    evaluationDate: new Date(),
  };

  const criterionResults = criterionScores.map(cs => ({
    criterionName: cs.criterionName,
    score: cs.score,
    justification: cs.justification || null,
  }));

  return await SkillPassport.create({
    nanoid: nanoid(),
    submissionId: submission._id,
    studentId: submission.studentId,
    taskId: task._id,
    snapshot,
    criterionResults,
    weightedScore,
    feedback,
    visibility: 'public',
    generatedAt: new Date(),
  });
};

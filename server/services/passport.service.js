const { nanoid } = require('nanoid');
const SkillPassport = require('../models/SkillPassport');

/**
 * Create a SkillPassport document for a completed evaluation.
 *
 * @param {object} submission - Mongoose Submission document
 * @param {object} task - Mongoose Task document
 * @param {object} evaluationResult - { criterionScores, feedback }
 * @param {object|null} studentProfile - Mongoose StudentProfile document
 * @param {object|null} companyProfile - Mongoose CompanyProfile document
 * @returns {Promise<object>} Created SkillPassport document
 */
const createPassport = async (submission, task, evaluationResult, studentProfile, companyProfile) => {
  const { criterionScores, feedback } = evaluationResult;

  // Calculate weighted score: sum(score * weight / 100)
  const weightedScore = task.rubric.reduce((total, criterion) => {
    const match = criterionScores.find(
      (cs) => cs.criterionName === criterion.name
    );
    const score = match ? match.score : 0;
    return total + score * (criterion.weight / 100);
  }, 0);

  const passportId = nanoid();

  const snapshot = {
    studentName: studentProfile ? studentProfile.fullName : null,
    taskTitle: task.title,
    companyName: companyProfile ? companyProfile.name : null,
    taskCategory: task.category,
    submissionDate: submission.submittedAt,
    evaluationDate: new Date(),
  };

  const criterionResults = criterionScores.map((cs) => ({
    criterionName: cs.criterionName,
    score: cs.score,
    justification: cs.justification || null,
  }));

  const passport = await SkillPassport.create({
    nanoid: passportId,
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

  return passport;
};

module.exports = { createPassport };

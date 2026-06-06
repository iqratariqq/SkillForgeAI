const mongoose = require('mongoose');

const SkillPassportSchema = new mongoose.Schema({
  nanoid: {
    type: String,
    required: true,
    unique: true,
  },
  submissionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Submission',
    required: true,
    unique: true,
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  taskId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: true,
  },
  snapshot: {
    studentName: { type: String, default: null },
    taskTitle: { type: String, default: null },
    companyName: { type: String, default: null },
    taskCategory: { type: String, default: null },
    submissionDate: { type: Date, default: null },
    evaluationDate: { type: Date, default: null },
  },
  criterionResults: [
    {
      criterionName: { type: String, required: true },
      score: { type: Number, required: true },
      justification: { type: String, default: null },
    },
  ],
  weightedScore: {
    type: Number,
    required: true,
  },
  feedback: {
    type: String,
    default: null,
  },
  visibility: {
    type: String,
    enum: ['public', 'private'],
    default: 'public',
  },
  generatedAt: {
    type: Date,
    default: Date.now,
  },
});

SkillPassportSchema.index({ nanoid: 1 }, { unique: true });
SkillPassportSchema.index({ studentId: 1 });
SkillPassportSchema.index({ submissionId: 1 }, { unique: true });

module.exports = mongoose.model('SkillPassport', SkillPassportSchema);

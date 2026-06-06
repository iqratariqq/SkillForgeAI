const mongoose = require('mongoose');

const CriterionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      minlength: 1,
      maxlength: 1000,
    },
    weight: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      validate: {
        validator: Number.isInteger,
        message: 'Weight must be a whole number',
      },
    },
  },
  { _id: true }
);

const TaskSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      minlength: 1,
      maxlength: 5000,
    },
    category: {
      type: String,
      required: true,
      enum: [
        'Web Development',
        'Mobile Development',
        'Data Science',
        'Design',
        'Teaching',
        'Marketing',
        'Writing',
        'Finance',
        'Engineering',
        'Other',
      ],
    },
    submissionType: {
      type: String,
      required: true,
      enum: ['text', 'file', 'both'],
    },
    status: {
      type: String,
      enum: ['Draft', 'Open', 'In Progress', 'Evaluating', 'Completed'],
      default: 'Draft',
    },
    registrationDeadline: {
      type: Date,
      required: true,
    },
    submissionDeadline: {
      type: Date,
      required: true,
    },
    rubric: {
      type: [CriterionSchema],
      validate: {
        validator: function (arr) {
          if (!arr || arr.length < 1 || arr.length > 10) return false;
          const sum = arr.reduce((s, c) => s + (c.weight || 0), 0);
          return sum === 100;
        },
        message: 'Rubric must have 1-10 criteria and weights must sum to 100',
      },
    },
  },
  { timestamps: true }
);

// Indexes for scheduler and discovery queries
TaskSchema.index({ status: 1, registrationDeadline: 1 });
TaskSchema.index({ status: 1, submissionDeadline: 1 });
TaskSchema.index({ category: 1 });
TaskSchema.index({ companyId: 1, status: 1 });

module.exports = mongoose.model('Task', TaskSchema);

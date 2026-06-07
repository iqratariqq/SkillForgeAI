import mongoose from 'mongoose';

const SubmissionSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
    textContent: { type: String, maxlength: 10000, default: null },
    fileUrl: { type: String, default: null },
    fileType: { type: String, enum: ['pdf', 'docx', 'png', 'jpg', null], default: null },
    extractedText: { type: String, default: null },
    submittedAt: { type: Date, default: Date.now },
    evaluationStatus: {
      type: String,
      enum: ['pending', 'evaluating', 'completed', 'failed'],
      default: 'pending',
    },
    evaluationFailureReason: { type: String, default: null },
    retryCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

SubmissionSchema.index({ studentId: 1, taskId: 1 }, { unique: true });
SubmissionSchema.index({ taskId: 1, evaluationStatus: 1 });

export default mongoose.model('Submission', SubmissionSchema);

const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['student', 'company', 'admin'],
      required: true,
    },
    approvalStatus: {
      type: String,
      enum: ['active', 'pending', 'rejected'],
      default: 'active',
    },
    rejectionReason: {
      type: String,
      maxlength: 500,
      default: null,
    },
  },
  { timestamps: true }
);

// Pre-save hook: set approvalStatus default based on role
UserSchema.pre('save', function (next) {
  if (this.isNew) {
    if (this.role === 'company') {
      this.approvalStatus = 'pending';
    } else {
      // admin and student → active
      this.approvalStatus = 'active';
    }
  }
  next();
});

module.exports = mongoose.model('User', UserSchema);

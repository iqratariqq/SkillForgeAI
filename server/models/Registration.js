const mongoose = require('mongoose');

const RegistrationSchema = new mongoose.Schema({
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
  registeredAt: {
    type: Date,
    default: Date.now,
  },
});

// Compound unique index — prevents duplicate registration
RegistrationSchema.index({ studentId: 1, taskId: 1 }, { unique: true });

module.exports = mongoose.model('Registration', RegistrationSchema);

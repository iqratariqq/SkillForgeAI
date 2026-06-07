import mongoose from 'mongoose';

const StudentProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    fullName: { type: String, trim: true, maxlength: 100, default: null },
    photoUrl: { type: String, default: null },
    bio: { type: String, maxlength: 500, default: null },
    fieldOfInterest: { type: String, maxlength: 100, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('StudentProfile', StudentProfileSchema);

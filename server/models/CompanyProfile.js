import mongoose from 'mongoose';

const CompanyProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    name: { type: String, trim: true, minlength: 1, maxlength: 100, default: null },
    industry: { type: String, trim: true, minlength: 1, maxlength: 100, default: null },
    description: { type: String, minlength: 1, maxlength: 1000, default: null },
    logoUrl: { type: String, default: null },
    website: {
      type: String,
      default: null,
      validate: {
        validator: (v) => !v || /^https?:\/\/.+/.test(v),
        message: 'Website must begin with http:// or https://',
      },
    },
    isProfileComplete: { type: Boolean, default: false },
  },
  { timestamps: true }
);

CompanyProfileSchema.pre('save', function (next) {
  this.isProfileComplete = !!(this.name && this.industry && this.description);
  next();
});

export default mongoose.model('CompanyProfile', CompanyProfileSchema);

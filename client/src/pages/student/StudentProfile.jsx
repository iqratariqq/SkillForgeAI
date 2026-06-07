import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  User, Pencil, X, Save, AlertCircle,
  Briefcase, FileText, CheckCircle,
} from 'lucide-react';
import { useStudentProfile, useUpdateStudentProfile } from '../../hooks/useProfile.js';
import { useGlobalToast } from '../../context/ToastContext.jsx';
import LoadingSpinner, { SkeletonCard } from '../../components/LoadingSpinner';

const schema = z.object({
  fullName:        z.string().min(1, 'Full name is required').max(100),
  bio:             z.string().max(500, 'Max 500 characters').optional().or(z.literal('')),
  fieldOfInterest: z.string().max(100, 'Max 100 characters').optional().or(z.literal('')),
});

/* ── Avatar initials ── */
const Avatar = ({ name, size = 'lg' }) => {
  const letter = name ? name[0].toUpperCase() : '?';
  const cls = size === 'lg'
    ? 'w-20 h-20 text-2xl'
    : 'w-12 h-12 text-lg';
  return (
    <div className={`${cls} rounded-full bg-indigo-600 flex items-center justify-center
                    text-white font-bold flex-shrink-0`}>
      {letter}
    </div>
  );
};

/* ── Info row ── */
const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3 py-3 border-b border-surface-3 last:border-0">
    <Icon className="w-4 h-4 text-text-muted mt-0.5 flex-shrink-0" />
    <div className="flex-1 min-w-0">
      <p className="text-xs text-text-muted mb-0.5">{label}</p>
      <p className="text-sm text-text-primary leading-relaxed">
        {value || <span className="text-text-muted italic">Not set</span>}
      </p>
    </div>
  </div>
);

export default function StudentProfile() {
  const toast    = useGlobalToast();
  const [editing, setEditing] = useState(false);

  const { data, isLoading, isError } = useStudentProfile();
  const profile = data?.profile;

  const mutation = useUpdateStudentProfile({
    onSuccess: () => {
      toast.success('Profile saved.');
      setEditing(false);
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Save failed.'),
  });

  const { register, handleSubmit, reset, watch,
    formState: { errors, isDirty } } =
    useForm({ resolver: zodResolver(schema) });

  // Populate form whenever profile loads or editing starts
  useEffect(() => {
    if (profile) {
      reset({
        fullName:        profile.fullName        || '',
        bio:             profile.bio             || '',
        fieldOfInterest: profile.fieldOfInterest || '',
      });
    }
  }, [profile, reset]);

  const bioVal      = watch('bio')             || '';
  const interestVal = watch('fieldOfInterest') || '';

  const handleCancel = () => {
    reset({
      fullName:        profile?.fullName        || '',
      bio:             profile?.bio             || '',
      fieldOfInterest: profile?.fieldOfInterest || '',
    });
    setEditing(false);
  };

  return (
    <div className="page-container max-w-2xl">

      {/* Header */}
      <div className="page-header">
        <h1 className="page-title flex items-center gap-2">
          <User className="w-6 h-6 text-indigo-400" /> My Profile
        </h1>
        <p className="page-subtitle">
          This information appears on your Skill Passports
        </p>
      </div>

      {isLoading ? (
        <SkeletonCard rows={5} />
      ) : isError ? (
        <div className="alert-error animate-enter">
          <AlertCircle className="w-4 h-4" /> Failed to load profile.
        </div>
      ) : !editing ? (

        /* ── VIEW MODE ── */
        <div className="card animate-enter">
          {/* Top section: avatar + name + edit button */}
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <Avatar name={profile?.fullName} size="lg" />
              <div>
                <h2 className="text-xl font-bold text-text-primary">
                  {profile?.fullName || <span className="text-text-muted italic text-base">No name set</span>}
                </h2>
                {profile?.fieldOfInterest && (
                  <p className="text-sm text-indigo-400 mt-0.5">{profile.fieldOfInterest}</p>
                )}
              </div>
            </div>

            <button
              onClick={() => setEditing(true)}
              className="btn btn-secondary btn-sm flex-shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Profile
            </button>
          </div>

          {/* Info rows */}
          <div>
            <InfoRow
              icon={User}
              label="Full name"
              value={profile?.fullName}
            />
            <InfoRow
              icon={Briefcase}
              label="Field of interest"
              value={profile?.fieldOfInterest}
            />
            <InfoRow
              icon={FileText}
              label="Bio"
              value={profile?.bio}
            />
          </div>

          {/* Completeness hint */}
          {!profile?.fullName && (
            <div className="alert-warning mt-4 animate-enter">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span className="text-sm">
                Add your full name before registering for tasks — it appears on your Skill Passport.
              </span>
            </div>
          )}
        </div>

      ) : (

        /* ── EDIT MODE ── */
        <form
          onSubmit={handleSubmit(d => mutation.mutate(d))}
          className="card space-y-5 animate-scale-in"
          noValidate
        >
          {/* Edit header */}
          <div className="flex items-center justify-between pb-4 border-b border-surface-3">
            <div className="flex items-center gap-3">
              <Avatar name={profile?.fullName} size="sm" />
              <div>
                <p className="text-sm font-semibold text-text-primary">Edit Profile</p>
                <p className="text-xs text-text-muted">Changes appear on your Skill Passports</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCancel}
              className="btn btn-ghost btn-sm"
              aria-label="Cancel editing"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Full name */}
          <div>
            <label className="input-label" htmlFor="fullName">
              Full name <span className="text-danger-text">*</span>
            </label>
            <input
              id="fullName"
              type="text"
              className="input-field"
              placeholder="Your full name"
              {...register('fullName')}
              aria-invalid={!!errors.fullName}
            />
            {errors.fullName && <p className="input-error">{errors.fullName.message}</p>}
          </div>

          {/* Field of interest */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="input-label mb-0" htmlFor="fieldOfInterest">
                Field of interest
              </label>
              <span className="text-xs text-text-muted">{interestVal.length}/100</span>
            </div>
            <input
              id="fieldOfInterest"
              type="text"
              className="input-field"
              placeholder="e.g. Web Development, Data Science, Design"
              {...register('fieldOfInterest')}
            />
            {errors.fieldOfInterest && <p className="input-error">{errors.fieldOfInterest.message}</p>}
          </div>

          {/* Bio */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="input-label mb-0" htmlFor="bio">Bio</label>
              <span className={`text-xs ${bioVal.length > 480 ? 'text-warning-text' : 'text-text-muted'}`}>
                {bioVal.length}/500
              </span>
            </div>
            <textarea
              id="bio"
              rows={4}
              className="input-field resize-none"
              placeholder="A short introduction about yourself..."
              {...register('bio')}
            />
            {errors.bio && <p className="input-error">{errors.bio.message}</p>}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 justify-end pt-1 border-t border-surface-3">
            <button
              type="button"
              onClick={handleCancel}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isDirty || mutation.isPending}
              className="btn btn-primary"
            >
              {mutation.isPending
                ? <LoadingSpinner size="sm" />
                : <><Save className="w-4 h-4" /> Save changes</>
              }
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

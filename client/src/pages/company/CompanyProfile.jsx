import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Building2, Globe, Pencil, X, Save,
  Info, CheckCircle, AlertCircle, Briefcase, FileText, Link2,
} from 'lucide-react';
import { useCompanyProfile, useUpdateCompanyProfile } from '../../hooks/useProfile.js';
import { useGlobalToast } from '../../context/ToastContext.jsx';
import LoadingSpinner, { SkeletonCard } from '../../components/LoadingSpinner';

const schema = z.object({
  name:        z.string().min(1, 'Company name is required').max(100),
  industry:    z.string().min(1, 'Industry is required').max(100),
  description: z.string().min(1, 'Description is required').max(1000),
  website:     z.string()
    .regex(/^(https?:\/\/.+)?$/, 'Must start with http:// or https://')
    .optional().or(z.literal('')),
});

/* ── Company avatar (initials) ── */
const CompanyAvatar = ({ name, size = 'lg' }) => {
  const letter = name ? name[0].toUpperCase() : '?';
  const cls = size === 'lg' ? 'w-20 h-20 text-2xl' : 'w-12 h-12 text-lg';
  return (
    <div className={`${cls} rounded-xl bg-violet-600/20 border border-violet-500/30
                    flex items-center justify-center text-violet-400 font-bold flex-shrink-0`}>
      {letter}
    </div>
  );
};

/* ── Info row ── */
const InfoRow = ({ icon: Icon, label, value, isLink }) => (
  <div className="flex items-start gap-3 py-3 border-b border-surface-3 last:border-0">
    <Icon className="w-4 h-4 text-text-muted mt-0.5 flex-shrink-0" />
    <div className="flex-1 min-w-0">
      <p className="text-xs text-text-muted mb-0.5">{label}</p>
      {value ? (
        isLink ? (
          <a href={value} target="_blank" rel="noopener noreferrer"
            className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors break-all">
            {value}
          </a>
        ) : (
          <p className="text-sm text-text-primary leading-relaxed break-words">{value}</p>
        )
      ) : (
        <p className="text-sm text-text-muted italic">Not set</p>
      )}
    </div>
  </div>
);

export default function CompanyProfile() {
  const toast    = useGlobalToast();
  const [editing, setEditing] = useState(false);

  const { data, isLoading } = useCompanyProfile();
  const profile = data?.profile;

  const mutation = useUpdateCompanyProfile({
    onSuccess: () => {
      toast.success('Profile saved.');
      setEditing(false);
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Save failed.'),
  });

  const { register, handleSubmit, reset, watch,
    formState: { errors, isDirty } } =
    useForm({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (profile) {
      reset({
        name:        profile.name        || '',
        industry:    profile.industry    || '',
        description: profile.description || '',
        website:     profile.website     || '',
      });
    }
  }, [profile, reset]);

  const descValue  = watch('description') || '';
  const isComplete = profile?.isProfileComplete;

  const handleCancel = () => {
    reset({
      name:        profile?.name        || '',
      industry:    profile?.industry    || '',
      description: profile?.description || '',
      website:     profile?.website     || '',
    });
    setEditing(false);
  };

  return (
    <div className="page-container max-w-2xl">

      {/* Header */}
      <div className="page-header">
        <h1 className="page-title flex items-center gap-2">
          <Building2 className="w-6 h-6 text-indigo-400" /> Company Profile
        </h1>
        <p className="page-subtitle">
          Shown to students on your task listings
        </p>
      </div>

      {isLoading ? (
        <SkeletonCard rows={5} />
      ) : !editing ? (

        /* ── VIEW MODE ── */
        <div className="space-y-4">

          {/* Completeness banner */}
          <div className={`rounded-lg border p-4 flex items-center gap-3 text-sm animate-enter
                           ${isComplete
                             ? 'bg-success-bg border-success-border/40 text-success-text'
                             : 'bg-warning-bg border-warning-border/40 text-warning-text'}`}>
            {isComplete
              ? <CheckCircle className="w-4 h-4 flex-shrink-0" />
              : <Info        className="w-4 h-4 flex-shrink-0" />
            }
            {isComplete
              ? 'Profile complete — you can publish tasks.'
              : 'Complete your profile to unlock task publishing.'
            }
          </div>

          {/* Profile card */}
          <div className="card animate-enter">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div className="flex items-center gap-4">
                <CompanyAvatar name={profile?.name} size="lg" />
                <div>
                  <h2 className="text-xl font-bold text-text-primary">
                    {profile?.name || <span className="text-text-muted italic text-base">Company name not set</span>}
                  </h2>
                  {profile?.industry && (
                    <p className="text-sm text-violet-400 mt-0.5">{profile.industry}</p>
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

            <div>
              <InfoRow icon={Briefcase} label="Industry"     value={profile?.industry}    />
              <InfoRow icon={FileText}  label="Description"  value={profile?.description} />
              <InfoRow icon={Globe}     label="Website"      value={profile?.website} isLink />
            </div>
          </div>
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
              <CompanyAvatar name={profile?.name} size="sm" />
              <div>
                <p className="text-sm font-semibold text-text-primary">Edit Company Profile</p>
                <p className="text-xs text-text-muted">Visible to students on task listings</p>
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

          {/* Name */}
          <div>
            <label className="input-label" htmlFor="cp-name">
              Company name <span className="text-danger-text">*</span>
            </label>
            <input id="cp-name" type="text" className="input-field"
              placeholder="e.g. Acme Corp" {...register('name')} />
            {errors.name && <p className="input-error">{errors.name.message}</p>}
          </div>

          {/* Industry */}
          <div>
            <label className="input-label" htmlFor="cp-industry">
              Industry <span className="text-danger-text">*</span>
            </label>
            <input id="cp-industry" type="text" className="input-field"
              placeholder="e.g. Technology, Healthcare, Finance" {...register('industry')} />
            {errors.industry && <p className="input-error">{errors.industry.message}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="input-label" htmlFor="cp-desc">
              Description <span className="text-danger-text">*</span>
            </label>
            <textarea id="cp-desc" rows={5} className="input-field resize-none"
              placeholder="Tell students about your company and what you're looking for..."
              {...register('description')} />
            <div className="flex justify-between mt-1.5">
              {errors.description
                ? <p className="input-error">{errors.description.message}</p>
                : <span />
              }
              <p className={`text-xs ${descValue.length > 950 ? 'text-warning-text' : 'text-text-muted'}`}>
                {descValue.length}/1000
              </p>
            </div>
          </div>

          {/* Website */}
          <div>
            <label className="input-label" htmlFor="cp-website">
              Website
              <span className="text-text-muted text-xs font-normal ml-1">(optional)</span>
            </label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              <input id="cp-website" type="url" className="input-field pl-9"
                placeholder="https://yourcompany.com" {...register('website')} />
            </div>
            {errors.website && <p className="input-error">{errors.website.message}</p>}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 justify-end pt-1 border-t border-surface-3">
            <button type="button" onClick={handleCancel} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={!isDirty || mutation.isPending} className="btn btn-primary">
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

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Save, CheckCircle, AlertCircle } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner, { SkeletonCard } from '../../components/LoadingSpinner';

const schema = z.object({
  fullName:       z.string().min(1,'Full name is required').max(100),
  bio:            z.string().max(500,'Max 500 characters').optional().or(z.literal('')),
  fieldOfInterest:z.string().max(100,'Max 100 characters').optional().or(z.literal('')),
});

export default function StudentProfile() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState(null);

  const showToast = (type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3000);
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ['student-profile'],
    queryFn:  () => api.get('/profile/student').then(r => r.data),
  });

  const { register, handleSubmit, reset, watch,
    formState: { errors, isDirty, isSubmitting } } =
    useForm({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (data?.profile) {
      reset({
        fullName:        data.profile.fullName        || '',
        bio:             data.profile.bio             || '',
        fieldOfInterest: data.profile.fieldOfInterest || '',
      });
    }
  }, [data, reset]);

  const mutation = useMutation({
    mutationFn: (payload) => api.put('/profile/student', payload),
    onSuccess: () => {
      showToast('success', 'Profile saved.');
      queryClient.invalidateQueries({ queryKey: ['student-profile'] });
    },
    onError: (err) => showToast('error', err.response?.data?.error || 'Save failed.'),
  });

  const bioVal      = watch('bio')             || '';
  const interestVal = watch('fieldOfInterest') || '';

  return (
    <div className="page-container max-w-2xl">

      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 animate-fade-in-up px-4 py-3 rounded-lg
                         border shadow-xl text-sm font-medium flex items-center gap-2
                         ${toast.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {toast.type === 'success'
            ? <CheckCircle className="w-4 h-4" />
            : <AlertCircle className="w-4 h-4" />
          }
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="page-header">
        <h1 className="page-title flex items-center gap-2">
          <User className="w-6 h-6 text-indigo-400" />
          My Profile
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
      ) : (
        <form
          onSubmit={handleSubmit(d => mutation.mutate(d))}
          className="card space-y-5"
          noValidate
        >

          {/* Full name */}
          <div>
            <label className="input-label" htmlFor="fullName">
              Full name <span className="text-danger-text">*</span>
            </label>
            <input
              id="fullName"
              type="text"
              className="input-field"
              placeholder="Your full name (shown on Skill Passports)"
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
              placeholder="A short introduction about yourself, your skills, and what you're working toward..."
              {...register('bio')}
            />
            {errors.bio && <p className="input-error">{errors.bio.message}</p>}
          </div>

          <div className="flex justify-end pt-1 border-t border-surface-3">
            <button
              type="submit"
              disabled={!isDirty || isSubmitting || mutation.isPending}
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

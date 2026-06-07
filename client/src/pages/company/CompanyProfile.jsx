import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Globe, Info, CheckCircle, AlertCircle, Save } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner, { SkeletonCard } from '../../components/LoadingSpinner';

const schema = z.object({
  name:        z.string().min(1, 'Company name is required').max(100),
  industry:    z.string().min(1, 'Industry is required').max(100),
  description: z.string().min(1, 'Description is required').max(1000),
  website:     z.string()
    .regex(/^(https?:\/\/.+)?$/, 'Must start with http:// or https://')
    .optional()
    .or(z.literal('')),
});

export default function CompanyProfile() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState(null);

  const showToast = (type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3000);
  };

  const { data, isLoading } = useQuery({
    queryKey: ['company-profile'],
    queryFn: () => api.get('/profile/company').then(r => r.data),
  });

  const { register, handleSubmit, reset, watch,
    formState: { errors, isDirty, isSubmitting } } =
    useForm({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (data?.profile) {
      reset({
        name:        data.profile.name        || '',
        industry:    data.profile.industry    || '',
        description: data.profile.description || '',
        website:     data.profile.website     || '',
      });
    }
  }, [data, reset]);

  const descValue = watch('description') || '';
  const isComplete = data?.profile?.isProfileComplete;

  const mutation = useMutation({
    mutationFn: (payload) => api.put('/profile/company', payload),
    onSuccess: () => {
      showToast('success', 'Profile saved.');
      queryClient.invalidateQueries({ queryKey: ['company-profile'] });
      queryClient.invalidateQueries({ queryKey: ['company-tasks'] });
    },
    onError: (err) => showToast('error', err.response?.data?.error || 'Save failed.'),
  });

  return (
    <div className="page-container max-w-3xl">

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

      <div className="page-header">
        <h1 className="page-title flex items-center gap-2">
          <Building2 className="w-6 h-6 text-indigo-400" />
          Company Profile
        </h1>
        <p className="page-subtitle">
          This information is shown to students on your task listings
        </p>
      </div>

      {/* Profile complete banner */}
      {!isLoading && (
        <div className={`rounded-lg border p-4 mb-6 flex items-center gap-3 text-sm animate-enter
                         ${isComplete
                           ? 'bg-success-bg border-success-border/40 text-success-text'
                           : 'bg-warning-bg border-warning-border/40 text-warning-text'}`}>
          {isComplete
            ? <CheckCircle className="w-4 h-4 flex-shrink-0" />
            : <Info className="w-4 h-4 flex-shrink-0" />
          }
          {isComplete
            ? 'Profile complete — you can publish tasks.'
            : 'Complete all required fields to unlock task publishing.'
          }
        </div>
      )}

      {isLoading ? (
        <SkeletonCard rows={5} />
      ) : (
        <form
          onSubmit={handleSubmit(data => mutation.mutate(data))}
          className="card space-y-5"
          noValidate
        >
          {/* Name */}
          <div>
            <label className="input-label" htmlFor="cp-name">
              Company name <span className="text-danger-text">*</span>
            </label>
            <input
              id="cp-name"
              type="text"
              className="input-field"
              placeholder="e.g. Acme Corp"
              {...register('name')}
            />
            {errors.name && <p className="input-error">{errors.name.message}</p>}
          </div>

          {/* Industry */}
          <div>
            <label className="input-label" htmlFor="cp-industry">
              Industry <span className="text-danger-text">*</span>
            </label>
            <input
              id="cp-industry"
              type="text"
              className="input-field"
              placeholder="e.g. Technology, Healthcare, Finance"
              {...register('industry')}
            />
            {errors.industry && <p className="input-error">{errors.industry.message}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="input-label" htmlFor="cp-desc">
              Description <span className="text-danger-text">*</span>
            </label>
            <textarea
              id="cp-desc"
              rows={5}
              className="input-field resize-none"
              placeholder="Tell students about your company, what you do, and what kind of talent you're looking for..."
              {...register('description')}
            />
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
              Website <span className="text-text-muted text-xs font-normal">(optional)</span>
            </label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              <input
                id="cp-website"
                type="url"
                className="input-field pl-9"
                placeholder="https://yourcompany.com"
                {...register('website')}
              />
            </div>
            {errors.website && <p className="input-error">{errors.website.message}</p>}
          </div>

          {/* Save */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-surface-3">
            <button
              type="submit"
              disabled={!isDirty || isSubmitting || mutation.isPending}
              className="btn btn-primary"
            >
              {mutation.isPending
                ? <LoadingSpinner size="sm" />
                : <><Save className="w-4 h-4" />Save changes</>
              }
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

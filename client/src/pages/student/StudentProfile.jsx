import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';

const schema = z.object({
  fullName: z.string().min(1, 'Full name is required').max(100, 'Max 100 characters'),
  bio: z.string().max(500, 'Max 500 characters').optional().or(z.literal('')),
  fieldOfInterest: z.string().max(100, 'Max 100 characters').optional().or(z.literal('')),
});

const StudentProfile = () => {
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['student-profile'],
    queryFn: () => api.get('/profile/student').then((r) => r.data),
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({ resolver: zodResolver(schema) });

  // Populate form when data loads
  useEffect(() => {
    if (data?.profile) {
      reset({
        fullName: data.profile.fullName || '',
        bio: data.profile.bio || '',
        fieldOfInterest: data.profile.fieldOfInterest || '',
      });
    }
  }, [data, reset]);

  const [successMsg, setSuccessMsg] = React.useState('');
  const [serverError, setServerError] = React.useState('');

  const updateMutation = useMutation({
    mutationFn: (payload) => api.put('/profile/student', payload),
    onSuccess: () => {
      setSuccessMsg('Profile updated successfully!');
      setServerError('');
      queryClient.invalidateQueries({ queryKey: ['student-profile'] });
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err) => {
      setServerError(err.response?.data?.error || 'Update failed.');
    },
  });

  const bioValue = watch('bio') || '';
  const interestValue = watch('fieldOfInterest') || '';

  const onSubmit = (formData) => {
    setSuccessMsg('');
    setServerError('');
    updateMutation.mutate(formData);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading profile..." />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-700">Failed to load profile.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
        <p className="text-gray-500 mt-1">This information will appear on your Skill Passports</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          {successMsg && (
            <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3">
              <p className="text-sm text-green-700">{successMsg}</p>
            </div>
          )}
          {serverError && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3">
              <p className="text-sm text-red-700">{serverError}</p>
            </div>
          )}

          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-1">
              Full name <span className="text-red-500">*</span>
            </label>
            <input
              id="fullName"
              type="text"
              className="input-field"
              placeholder="Your full name"
              {...register('fullName')}
              aria-invalid={!!errors.fullName}
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="fieldOfInterest" className="block text-sm font-medium text-gray-700 mb-1">
              Field of interest
            </label>
            <input
              id="fieldOfInterest"
              type="text"
              className="input-field"
              placeholder="e.g. Web Development, Data Science..."
              {...register('fieldOfInterest')}
              aria-invalid={!!errors.fieldOfInterest}
            />
            <p className="text-xs text-gray-400 mt-1">{interestValue.length}/100</p>
            {errors.fieldOfInterest && (
              <p className="mt-1 text-xs text-red-600">{errors.fieldOfInterest.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="bio" className="block text-sm font-medium text-gray-700 mb-1">
              Bio
            </label>
            <textarea
              id="bio"
              rows={4}
              className="input-field resize-none"
              placeholder="A short introduction about yourself..."
              {...register('bio')}
              aria-invalid={!!errors.bio}
            />
            <p className="text-xs text-gray-400 mt-1">{bioValue.length}/500</p>
            {errors.bio && (
              <p className="mt-1 text-xs text-red-600">{errors.bio.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || updateMutation.isPending || !isDirty}
            className="btn-primary w-full"
          >
            {updateMutation.isPending ? <LoadingSpinner size="sm" /> : 'Save changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

// Need React import for useState
import React from 'react';
export default StudentProfile;

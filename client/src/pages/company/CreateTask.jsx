import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';

const CATEGORIES = [
  'Web Development', 'Mobile Development', 'Data Science', 'Design',
  'Teaching', 'Marketing', 'Writing', 'Finance', 'Engineering', 'Other',
];

const criterionSchema = z.object({
  name: z.string().min(1, 'Criterion name is required').max(200),
  description: z.string().min(1, 'Description is required').max(1000),
  weight: z.coerce.number().int('Must be a whole number').min(1).max(100),
});

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().min(1, 'Description is required').max(5000),
  category: z.enum(CATEGORIES, { required_error: 'Please select a category' }),
  submissionType: z.enum(['text', 'file', 'both']),
  registrationDeadline: z.string().min(1, 'Registration deadline is required'),
  submissionDeadline: z.string().min(1, 'Submission deadline is required'),
  rubric: z.array(criterionSchema).min(1, 'At least one criterion is required').max(10),
});

const CreateTask = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      submissionType: 'text',
      rubric: [{ name: '', description: '', weight: 50 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'rubric' });
  const rubric = watch('rubric') || [];
  const totalWeight = rubric.reduce((sum, c) => sum + (Number(c.weight) || 0), 0);
  const weightOk = totalWeight === 100;

  const saveMutation = useMutation({
    mutationFn: (data) => api.post('/tasks', data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['company-tasks'] });
      navigate('/company/dashboard');
    },
    onError: (err) => {
      setServerError(err.response?.data?.error || 'Failed to save task.');
    },
  });

  const publishMutation = useMutation({
    mutationFn: async (data) => {
      const createRes = await api.post('/tasks', data);
      const taskId = createRes.data.task._id;
      await api.post(`/tasks/${taskId}/publish`);
      return createRes.data.task;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-tasks'] });
      navigate('/company/dashboard');
    },
    onError: (err) => {
      setServerError(err.response?.data?.error || 'Failed to publish task.');
    },
  });

  const buildPayload = (data) => ({
    ...data,
    registrationDeadline: new Date(data.registrationDeadline).toISOString(),
    submissionDeadline: new Date(data.submissionDeadline).toISOString(),
    rubric: data.rubric.map((c) => ({ ...c, weight: Number(c.weight) })),
  });

  const onSaveDraft = handleSubmit((data) => {
    setServerError('');
    saveMutation.mutate(buildPayload(data));
  });

  const onPublish = handleSubmit((data) => {
    if (!weightOk) {
      setServerError(`Rubric weights must sum to 100 (current: ${totalWeight}).`);
      return;
    }
    setServerError('');
    publishMutation.mutate(buildPayload(data));
  });

  const isPending = saveMutation.isPending || publishMutation.isPending;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Create a New Task</h1>
        <p className="text-gray-500 mt-1">Define the challenge, deadline, and evaluation rubric</p>
      </div>

      {serverError && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-6">
          <p className="text-sm text-red-700">{serverError}</p>
        </div>
      )}

      <form className="space-y-6" noValidate>
        {/* Basic Info */}
        <div className="card space-y-5">
          <h2 className="font-semibold text-gray-900">Task Details</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input type="text" className="input-field" placeholder="e.g. Build a REST API" {...register('title')} />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea rows={6} className="input-field resize-y" placeholder="Describe the task requirements in detail..." {...register('description')} />
            {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select className="input-field" {...register('category')}>
                <option value="">Select category</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.category && <p className="mt-1 text-xs text-red-600">{errors.category.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Submission Type</label>
              <div className="flex gap-4 mt-2">
                {['text', 'file', 'both'].map((type) => (
                  <label key={type} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" value={type} {...register('submissionType')} className="accent-sky-600" />
                    <span className="text-sm capitalize">{type}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Registration Deadline</label>
              <input type="datetime-local" className="input-field" {...register('registrationDeadline')} />
              {errors.registrationDeadline && <p className="mt-1 text-xs text-red-600">{errors.registrationDeadline.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Submission Deadline</label>
              <input type="datetime-local" className="input-field" {...register('submissionDeadline')} />
              {errors.submissionDeadline && <p className="mt-1 text-xs text-red-600">{errors.submissionDeadline.message}</p>}
            </div>
          </div>
        </div>

        {/* Rubric Builder */}
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Evaluation Rubric</h2>
            <div className="flex items-center gap-3">
              <span className={`text-sm font-medium ${weightOk ? 'text-green-600' : 'text-red-600'}`}>
                Total: {totalWeight}% {weightOk ? '✓' : '(must be 100)'}
              </span>
              <button
                type="button"
                onClick={() => append({ name: '', description: '', weight: 10 })}
                disabled={fields.length >= 10}
                className="btn-secondary text-sm"
              >
                + Add Criterion
              </button>
            </div>
          </div>

          {errors.rubric?.root && <p className="text-xs text-red-600">{errors.rubric.root.message}</p>}

          <div className="space-y-4">
            {fields.map((field, i) => (
              <div key={field.id} className="bg-gray-50 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Criterion {i + 1}</span>
                  {fields.length > 1 && (
                    <button type="button" onClick={() => remove(i)} className="text-xs text-red-500 hover:text-red-700">
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <input type="text" className="input-field" placeholder="Criterion name" {...register(`rubric.${i}.name`)} />
                    {errors.rubric?.[i]?.name && <p className="mt-1 text-xs text-red-600">{errors.rubric[i].name.message}</p>}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <input type="number" className="input-field" placeholder="Weight" min={1} max={100} {...register(`rubric.${i}.weight`)} />
                      <span className="text-gray-500">%</span>
                    </div>
                    {errors.rubric?.[i]?.weight && <p className="mt-1 text-xs text-red-600">{errors.rubric[i].weight.message}</p>}
                  </div>
                </div>
                <textarea rows={2} className="input-field resize-none" placeholder="Describe what you're evaluating..." {...register(`rubric.${i}.description`)} />
                {errors.rubric?.[i]?.description && <p className="mt-1 text-xs text-red-600">{errors.rubric[i].description.message}</p>}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={isPending}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSaveDraft}
            disabled={isPending}
            className="btn-secondary"
          >
            {saveMutation.isPending ? <LoadingSpinner size="sm" /> : 'Save as Draft'}
          </button>
          <button
            type="button"
            onClick={onPublish}
            disabled={isPending || !weightOk}
            className="btn-primary"
            title={!weightOk ? 'Rubric weights must sum to 100 before publishing' : ''}
          >
            {publishMutation.isPending ? <LoadingSpinner size="sm" /> : 'Publish Task'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateTask;

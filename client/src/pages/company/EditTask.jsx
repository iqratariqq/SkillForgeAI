import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  FileText, Calendar, ListChecks, Plus, Trash2,
  Save, Send, AlertCircle, CheckCircle2, ChevronLeft,
} from 'lucide-react';
import { useTaskById, useUpdateTask, usePublishTask } from '../../hooks/useTasks.js';
import { useGlobalToast } from '../../context/ToastContext.jsx';
import LoadingSpinner, { SkeletonCard } from '../../components/LoadingSpinner';

const CATEGORIES = [
  'Web Development','Mobile Development','Data Science','Design',
  'Teaching','Marketing','Writing','Finance','Engineering','Other',
];

const criterionSchema = z.object({
  name:        z.string().min(1,'Name required').max(200),
  description: z.string().min(1,'Description required').max(1000),
  weight:      z.coerce.number().int('Whole number').min(1,'Min 1').max(100,'Max 100'),
});

const schema = z.object({
  title:                z.string().min(1,'Title is required').max(200),
  description:          z.string().min(1,'Description is required').max(5000),
  category:             z.enum(CATEGORIES, { required_error:'Select a category' }),
  submissionType:       z.enum(['text','file','both']),
  registrationDeadline: z.string().min(1,'Required'),
  submissionDeadline:   z.string().min(1,'Required'),
  rubric: z.array(criterionSchema).min(1,'At least one criterion').max(10),
});

/* Converts ISO date to datetime-local string */
const toLocal = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function EditTask() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const toast    = useGlobalToast();
  const [ready, setReady] = useState(false);

  const { data, isLoading, isError } = useTaskById(id);
  const task = data?.task;

  const updateMutation  = useUpdateTask({
    onSuccess: () => { toast.success('Draft saved.'); navigate('/company/dashboard'); },
    onError:   (err) => toast.error(err.response?.data?.error || 'Save failed.'),
  });

  const publishMutation = usePublishTask({
    onSuccess: () => { toast.success('Task published!'); navigate('/company/dashboard'); },
    onError:   (err) => toast.error(err.response?.data?.error || 'Publish failed.'),
  });

  const { register, handleSubmit, control, watch, reset,
    formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      submissionType: 'text',
      rubric: [{ name: '', description: '', weight: 100 }],
    },
  });

  /* Pre-fill form once task loads */
  useEffect(() => {
    if (!task) return;
    reset({
      title:                task.title        || '',
      description:          task.description  || '',
      category:             task.category     || '',
      submissionType:       task.submissionType || 'text',
      registrationDeadline: toLocal(task.registrationDeadline),
      submissionDeadline:   toLocal(task.submissionDeadline),
      rubric: task.rubric?.length
        ? task.rubric.map(c => ({ name: c.name, description: c.description, weight: c.weight }))
        : [{ name: '', description: '', weight: 100 }],
    });
    setReady(true);
  }, [task, reset]);

  const { fields, append, remove } = useFieldArray({ control, name: 'rubric' });
  const rubric      = watch('rubric') || [];
  const totalWeight = rubric.reduce((s, c) => s + (Number(c.weight) || 0), 0);
  const weightOk    = totalWeight === 100;
  const weightPct   = Math.min(totalWeight, 100);

  const buildPayload = (formData) => ({
    ...formData,
    registrationDeadline: new Date(formData.registrationDeadline).toISOString(),
    submissionDeadline:   new Date(formData.submissionDeadline).toISOString(),
    rubric: formData.rubric.map(c => ({ ...c, weight: Number(c.weight) })),
  });

  const onSave    = handleSubmit((d) => updateMutation.mutate({ id, data: buildPayload(d) }));
  const onPublish = handleSubmit((d) => {
    if (!weightOk) { toast.error(`Rubric weights must sum to 100 (current: ${totalWeight})`); return; }
    updateMutation.mutate(
      { id, data: buildPayload(d) },
      { onSuccess: () => publishMutation.mutate(id) }
    );
  });

  const isPending = updateMutation.isPending || publishMutation.isPending;

  if (isLoading) return <div className="page-container max-w-7xl"><SkeletonCard rows={6} /></div>;

  if (isError || (task && task.status !== 'Draft')) return (
    <div className="page-container max-w-7xl">
      <div className="alert-error animate-enter">
        <AlertCircle className="w-4 h-4" />
        {isError ? 'Task not found.' : 'Only Draft tasks can be edited.'}
      </div>
    </div>
  );

  return (
    <div className="page-container max-w-7xl">

      {/* Header */}
      <div className="page-header">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary
                     transition-colors mb-4"
        >
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="page-title">Edit Draft Task</h1>
        <p className="page-subtitle">Update task details — changes save as Draft until you publish</p>
      </div>

      {ready && (
        <form noValidate>
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

            {/* ── Left: Task Details (3/5) ── */}
            <div className="lg:col-span-3 space-y-5">

              <div className="card space-y-5">
                <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-400" />
                  Task Details
                </h2>

                <div>
                  <label className="input-label" htmlFor="et-title">
                    Title <span className="text-danger-text">*</span>
                  </label>
                  <input id="et-title" type="text" className="input-field"
                    placeholder="e.g. Build a REST API..." {...register('title')} />
                  {errors.title && <p className="input-error">{errors.title.message}</p>}
                </div>

                <div>
                  <label className="input-label" htmlFor="et-desc">
                    Description <span className="text-danger-text">*</span>
                  </label>
                  <textarea id="et-desc" rows={7} className="input-field resize-y"
                    placeholder="Describe the task requirements..." {...register('description')} />
                  {errors.description && <p className="input-error">{errors.description.message}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="input-label" htmlFor="et-cat">
                      Category <span className="text-danger-text">*</span>
                    </label>
                    <select id="et-cat" className="input-field" {...register('category')}>
                      <option value="">Select...</option>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    {errors.category && <p className="input-error">{errors.category.message}</p>}
                  </div>

                  <div>
                    <p className="input-label">Submission Type</p>
                    <div className="flex flex-col gap-2 mt-1">
                      {[
                        { value: 'text', label: 'Text only'  },
                        { value: 'file', label: 'File only'  },
                        { value: 'both', label: 'Text + File'},
                      ].map(({ value, label }) => (
                        <label key={value} className="flex items-center gap-2.5 cursor-pointer group">
                          <input type="radio" value={value}
                            className="w-3.5 h-3.5 accent-indigo-500"
                            {...register('submissionType')} />
                          <span className="text-sm text-text-secondary group-hover:text-text-primary transition-colors">
                            {label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="card space-y-4">
                <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-400" />
                  Deadlines
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="input-label" htmlFor="et-reg">
                      Registration closes <span className="text-danger-text">*</span>
                    </label>
                    <input id="et-reg" type="datetime-local" className="input-field"
                      {...register('registrationDeadline')} />
                    {errors.registrationDeadline && <p className="input-error">{errors.registrationDeadline.message}</p>}
                  </div>
                  <div>
                    <label className="input-label" htmlFor="et-sub">
                      Submission deadline <span className="text-danger-text">*</span>
                    </label>
                    <input id="et-sub" type="datetime-local" className="input-field"
                      {...register('submissionDeadline')} />
                    {errors.submissionDeadline && <p className="input-error">{errors.submissionDeadline.message}</p>}
                  </div>
                </div>
              </div>
            </div>

            {/* ── Right: Rubric Builder (2/5) sticky ── */}
            <div className="lg:col-span-2">
              <div className="card space-y-4 lg:sticky lg:top-20">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                    <ListChecks className="w-4 h-4 text-indigo-400" />
                    Evaluation Rubric
                  </h2>
                  <span className={`badge text-xs flex-shrink-0
                    ${weightOk ? 'badge-green' : totalWeight > 100 ? 'badge-red' : 'badge-yellow'}`}>
                    {totalWeight}% {weightOk ? '✓' : '/ 100'}
                  </span>
                </div>

                <div>
                  <div className="score-bar-track">
                    <div
                      className={`score-bar-fill transition-all duration-300
                        ${weightOk ? 'bg-success-text' : totalWeight > 100 ? 'bg-danger-text' : 'bg-indigo-500'}`}
                      style={{ width: `${weightPct}%` }}
                    />
                  </div>
                  <p className="text-xs text-text-muted mt-1">Weights must sum to exactly 100%</p>
                </div>

                <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                  {fields.map((field, i) => (
                    <div key={field.id}
                         className="bg-surface-2 border border-surface-3 rounded-lg p-3 space-y-2.5 animate-enter">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-text-secondary">Criterion {i + 1}</span>
                        {fields.length > 1 && (
                          <button type="button" onClick={() => remove(i)}
                            className="text-text-muted hover:text-danger-text transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <input type="text" className="input-field text-sm" placeholder="Criterion name"
                            {...register(`rubric.${i}.name`)} />
                          {errors.rubric?.[i]?.name && <p className="input-error">{errors.rubric[i].name.message}</p>}
                        </div>
                        <div className="w-20">
                          <div className="relative">
                            <input type="number" className="input-field text-sm pr-6" placeholder="0"
                              min={1} max={100} {...register(`rubric.${i}.weight`)} />
                            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-text-muted pointer-events-none">%</span>
                          </div>
                          {errors.rubric?.[i]?.weight && <p className="input-error">{errors.rubric[i].weight.message}</p>}
                        </div>
                      </div>
                      <textarea rows={2} className="input-field text-sm resize-none"
                        placeholder="What are you evaluating?" {...register(`rubric.${i}.description`)} />
                      {errors.rubric?.[i]?.description && <p className="input-error">{errors.rubric[i].description.message}</p>}
                    </div>
                  ))}
                </div>

                {fields.length < 10 && (
                  <button type="button"
                    onClick={() => append({ name: '', description: '', weight: 0 })}
                    className="btn btn-secondary w-full btn-sm">
                    <Plus className="w-3.5 h-3.5" />
                    Add Criterion
                    <span className="text-text-muted text-xs">({fields.length}/10)</span>
                  </button>
                )}

                <div className="divider" />

                <div className="flex flex-col gap-2">
                  <button type="button" onClick={onPublish}
                    disabled={isPending || !weightOk}
                    className="btn btn-primary w-full"
                    title={!weightOk ? 'Rubric weights must sum to 100' : ''}>
                    {publishMutation.isPending
                      ? <LoadingSpinner size="sm" />
                      : <><Send className="w-4 h-4" />Publish Task</>
                    }
                  </button>
                  <button type="button" onClick={onSave}
                    disabled={isPending}
                    className="btn btn-secondary w-full">
                    {updateMutation.isPending
                      ? <LoadingSpinner size="sm" />
                      : <><Save className="w-4 h-4" />Save Draft</>
                    }
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

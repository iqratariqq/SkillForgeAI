import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi } from '../api/tasks.api.js';

/** Student — browse open tasks with optional category filter and page */
export function useOpenTasks({ category, page } = {}) {
  return useQuery({
    queryKey: ['tasks', category, page],
    queryFn:  () => tasksApi.getOpen({ category: category || undefined, page }),
  });
}

/** Student — single task detail */
export function useTaskById(id) {
  return useQuery({
    queryKey: ['task', id],
    queryFn:  () => tasksApi.getById(id),
    enabled:  !!id,
  });
}

/** Company — all own tasks */
export function useCompanyTasks() {
  return useQuery({
    queryKey: ['company-tasks'],
    queryFn:  tasksApi.getMyTasks,
  });
}

/** Company — draft tasks only */
export function useCompanyDrafts() {
  return useQuery({
    queryKey: ['company-drafts'],
    queryFn:  tasksApi.getDrafts,
  });
}

/** Company — create task mutation */
export function useCreateTask(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: tasksApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['company-drafts'] });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

/** Company — update task mutation */
export function useUpdateTask(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => tasksApi.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['company-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', id] });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

/** Company — publish task mutation */
export function usePublishTask(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: tasksApi.publish,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-tasks'] });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

/** Company — delete draft mutation */
export function useDeleteTask(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: tasksApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['company-drafts'] });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

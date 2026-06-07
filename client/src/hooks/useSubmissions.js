import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { submissionsApi } from '../api/submissions.api.js';

/** Student — submit a solution */
export function useSubmitSolution(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: submissionsApi.submit,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-registrations'] });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

/** Company — task leaderboard */
export function useTaskLeaderboard(taskId) {
  return useQuery({
    queryKey: ['task-leaderboard', taskId],
    queryFn:  () => submissionsApi.getLeaderboard(taskId),
    enabled:  !!taskId,
  });
}

/** Company — task submission counts */
export function useTaskStats(taskId) {
  return useQuery({
    queryKey: ['task-stats', taskId],
    queryFn:  () => submissionsApi.getStats(taskId),
    enabled:  !!taskId,
  });
}

/** Company — paginated submission list */
export function useTaskSubmissions(taskId, page = 1) {
  return useQuery({
    queryKey: ['task-submissions', taskId, page],
    queryFn:  () => submissionsApi.getAll(taskId, { page }),
    enabled:  !!taskId,
  });
}

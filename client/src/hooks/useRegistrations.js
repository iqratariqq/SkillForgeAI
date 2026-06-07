import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { registrationsApi } from '../api/registrations.api.js';

/** Student — all registrations with enriched submission status */
export function useMyRegistrations() {
  return useQuery({
    queryKey: ['my-registrations'],
    queryFn:  registrationsApi.getMy,
  });
}

/**
 * Student — check if registered for a specific task.
 * Returns true/false (does not fire a separate request — reuses cached registrations).
 */
export function useIsRegistered(taskId) {
  const { data } = useMyRegistrations();
  if (!taskId || !data?.registrations) return false;
  return data.registrations.some(
    r => r.task?._id === taskId || r.task?._id?.toString() === taskId
  );
}

/** Student — register for a task */
export function useRegisterForTask(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: registrationsApi.register,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-registrations'] });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

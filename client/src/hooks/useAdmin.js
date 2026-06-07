import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api/admin.api.js';

export function useAdminStats() {
  return useQuery({
    queryKey: ['admin-stats'],
    queryFn:  adminApi.getStats,
  });
}

export function useAdminCompanies(status = 'pending') {
  return useQuery({
    queryKey: ['admin-companies', status],
    queryFn:  () => adminApi.getCompanies({ status }),
  });
}

export function useApproveCompany(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminApi.approve,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-companies'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

export function useRejectCompany(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }) => adminApi.reject(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-companies'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

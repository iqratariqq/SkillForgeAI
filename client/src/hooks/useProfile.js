import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { profileApi } from '../api/profile.api.js';

export function useCompanyProfile() {
  return useQuery({
    queryKey: ['company-profile'],
    queryFn:  profileApi.getCompany,
  });
}

export function useUpdateCompanyProfile(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: profileApi.updateCompany,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-profile'] });
      queryClient.invalidateQueries({ queryKey: ['company-tasks'] });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

export function useStudentProfile() {
  return useQuery({
    queryKey: ['student-profile'],
    queryFn:  profileApi.getStudent,
  });
}

export function useUpdateStudentProfile(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: profileApi.updateStudent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-profile'] });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

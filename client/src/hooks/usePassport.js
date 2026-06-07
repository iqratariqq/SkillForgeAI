import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { passportApi } from '../api/passport.api.js';

export function usePassport(nanoid) {
  return useQuery({
    queryKey: ['passport', nanoid],
    queryFn:  () => passportApi.getByNanoid(nanoid),
    enabled:  !!nanoid,
    retry:    false,
  });
}

export function useMyPassports() {
  return useQuery({
    queryKey: ['my-passports'],
    queryFn:  passportApi.getMy,
  });
}

export function useTogglePassportVisibility(options = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ nanoid, visibility }) => passportApi.toggleVisibility(nanoid, visibility),
    onSuccess: (_, { nanoid }) => {
      queryClient.invalidateQueries({ queryKey: ['passport', nanoid] });
      queryClient.invalidateQueries({ queryKey: ['my-passports'] });
      options.onSuccess?.();
    },
    onError: options.onError,
  });
}

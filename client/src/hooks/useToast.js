import { useState, useCallback } from 'react';

/**
 * useToast — lightweight per-component toast state.
 * For app-wide toasts use ToastContext instead.
 *
 * Usage:
 *   const { toast, showToast, clearToast } = useToast();
 *   showToast('success', 'Saved!');
 *   showToast('error', 'Something went wrong.');
 */
export function useToast(duration = 3500) {
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), duration);
  }, [duration]);

  const clearToast = useCallback(() => setToast(null), []);

  return { toast, showToast, clearToast };
}

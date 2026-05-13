import { useCallback, useState } from 'react';

export interface AsyncActionState<T> {
  data: T | null;
  error: string | null;
  isLoading: boolean;
}

export function useAsyncAction<T, Args extends unknown[]>(
  action: (...args: Args) => Promise<T>
): AsyncActionState<T> & { run: (...args: Args) => Promise<T | null>; reset: () => void } {
  const [state, setState] = useState<AsyncActionState<T>>({
    data: null,
    error: null,
    isLoading: false
  });

  const run = useCallback(
    async (...args: Args) => {
      setState((current) => ({ ...current, error: null, isLoading: true }));

      try {
        const data = await action(...args);
        setState({ data, error: null, isLoading: false });
        return data;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unexpected error';
        setState({ data: null, error: message, isLoading: false });
        return null;
      }
    },
    [action]
  );

  const reset = useCallback(() => {
    setState({ data: null, error: null, isLoading: false });
  }, []);

  return { ...state, run, reset };
}

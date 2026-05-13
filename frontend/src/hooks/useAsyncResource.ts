import { useCallback, useEffect, useState } from 'react';

interface AsyncState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

export function useAsyncResource<T>(
  loader: () => Promise<T>,
  options: { immediate?: boolean } = {}
) {
  const { immediate = true } = options;
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    error: null,
    loading: immediate
  });

  const run = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: null }));

    try {
      const data = await loader();
      setState({ data, error: null, loading: false });
      return data;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected error';
      setState((current) => ({ ...current, error: message, loading: false }));
      throw error;
    }
  }, [loader]);

  useEffect(() => {
    if (immediate) {
      void run().catch(() => {
        // The error is already stored in state and rendered by the caller.
      });
    }
  }, [immediate, run]);

  return { ...state, run };
}

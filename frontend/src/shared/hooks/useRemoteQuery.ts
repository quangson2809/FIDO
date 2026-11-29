import { useCallback, useEffect, useMemo, useState } from 'react';
import { normalizeApiError } from '../../services/http/apiError';
import type { ApiClientError } from '../../services/http/apiError';

// The loader identity is the request key. Never publish data for an older key.
export function useRemoteQuery<T>(load: () => Promise<T>, keepPreviousData = false) {
  const [revision, setRevision] = useState(0);
  const request = useMemo(() => ({ load, revision }), [load, revision]);
  const [result, setResult] = useState<{
    request: typeof request;
    data: T | null;
    error: ApiClientError | null;
  } | null>(null);
  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(request.load)
      .then(
        (data) => {
          if (active) setResult({ request, data, error: null });
        },
        (error: unknown) => {
          if (active) setResult((previous) => ({
            request,
            data: keepPreviousData && previous?.request.load === request.load ? previous.data : null,
            error: normalizeApiError(error),
          }));
        },
      );
    return () => {
      active = false;
    };
  }, [request, keepPreviousData]);
  const current = result?.request === request ? result : null;
  const reload = useCallback(() => setRevision((value) => value + 1), []);
  const previousData = keepPreviousData && result?.request.load === load ? result.data : null;
  return { data: current ? current.data : previousData, error: current?.error ?? null, loading: !current, reload };
}

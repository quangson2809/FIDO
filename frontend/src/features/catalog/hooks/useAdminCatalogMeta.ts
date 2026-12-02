import { getApiErrorMessage } from '@/shared/api/apiError';
import { useCallback, useEffect, useRef, useState } from 'react';
import { adminCatalogMetaService } from '../api/adminCatalogMetaApi';
import type { AdminCatalogMetaDto } from '../types';

interface CatalogMetaQuery {
  meta: AdminCatalogMetaDto | null;
  loading: boolean;
  error: string | null;
}

export function useAdminCatalogMeta(loadError: string) {
  const [query, setQuery] = useState<CatalogMetaQuery>({ meta: null, loading: true, error: null });
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const activeRequest = useRef<AbortController | null>(null);
  const mounted = useRef(false);
  const writing = useRef(false);

  const refresh = useCallback(async () => {
    activeRequest.current?.abort();
    const request = new AbortController();
    activeRequest.current = request;
    setQuery((current) => ({ ...current, loading: true }));
    try {
      const meta = await adminCatalogMetaService.getMeta(request.signal);
      if (!request.signal.aborted) setQuery({ meta, loading: false, error: null });
    } catch (failure: unknown) {
      if (!request.signal.aborted) {
        setQuery((current) => ({
          ...current,
          loading: false,
          error: getApiErrorMessage(failure, loadError),
        }));
      }
    }
  }, [loadError]);

  useEffect(() => {
    mounted.current = true;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) return refresh();
    });
    return () => {
      active = false;
      mounted.current = false;
      activeRequest.current?.abort();
    };
  }, [refresh]);

  function clearError() {
    setMutationError(null);
    setQuery((current) => (current.error ? { ...current, error: null } : current));
  }

  async function reload() {
    setMutationError(null);
    await refresh();
  }

  async function runMutation(
    mutation: () => Promise<unknown>,
    fallbackMessage: string,
    onCommitted?: () => void,
  ): Promise<boolean> {
    if (writing.current) return false;
    writing.current = true;
    setBusy(true);
    clearError();
    try {
      await mutation();
      if (!mounted.current) return false;
      onCommitted?.();
      await refresh();
      return mounted.current;
    } catch (failure: unknown) {
      if (mounted.current) setMutationError(getApiErrorMessage(failure, fallbackMessage));
      return false;
    } finally {
      writing.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return {
    meta: query.meta,
    loading: query.loading,
    busy,
    error: mutationError ?? query.error,
    reload,
    clearError,
    runMutation,
  };
}

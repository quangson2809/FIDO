import { useCallback, useState } from 'react';
import { useRemoteQuery } from '../../../shared/hooks/useRemoteQuery';
import { supplierApi } from '../api/supplierApi';

export function useActiveSuppliers() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const load = useCallback(
    () =>
      supplierApi.listSuppliers({
        status: 'ACTIVE',
        q: search || undefined,
        page,
        page_size: 20,
      }),
    [search, page],
  );
  const query = useRemoteQuery(load);
  return {
    ...query,
    search,
    setPage,
    setSearch: (value: string) => {
      setSearch(value);
      setPage(1);
    },
  };
}

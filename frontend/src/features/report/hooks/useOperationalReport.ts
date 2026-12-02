import { reportService } from '@/features/report/api/reportApi';
import { useRemoteQuery } from '@/shared/hooks/useRemoteQuery';
import { useCallback, useState } from 'react';

export function useOperationalReport(from: string, to: string) {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [slowPage, setSlowPage] = useState(1);
  const metrics = useRemoteQuery(
    useCallback(() => reportService.getOperationalMetrics(from, to), [from, to]),
  );
  const orders = useRemoteQuery(
    useCallback(
      () => reportService.listOperationalOrders(from, to, status, page),
      [from, to, status, page],
    ),
  );
  const slow = useRemoteQuery(
    useCallback(() => reportService.listSlowMovingProducts(slowPage), [slowPage]),
  );
  const data = metrics.data;

  return { status, setStatus, setPage, setSlowPage, metrics, orders, slow, data };
}

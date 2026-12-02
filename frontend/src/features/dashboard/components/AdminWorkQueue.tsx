import { Button } from '../../../shared/ui/button';
import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ADMIN_PATHS, adminOrderDetailPath } from '../../../shared/navigation/paths';
import { adminOrderService } from '../../orders/api/adminOrderApi';
import { goodsReceiptApi } from '../../inventory/api/goodsReceiptApi';
import { useRemoteQuery } from '../../../shared/hooks/useRemoteQuery';
import { QueryFeedback } from '../../../shared/components/QueryFeedback';

function PendingOrders({ showAmounts }: { showAmounts: boolean }) {
  const query = useRemoteQuery(
    useCallback(
      () => adminOrderService.list({ order_status: 'PENDING', page: 1, page_size: 5 }),
      [],
    ),
  );
  return (
    <article className="admin-work-card">
      <h2>Đơn chờ xác nhận</h2>
      <QueryFeedback
        loading={query.loading}
        error={query.error}
        empty={query.data?.data.length === 0}
        onRetry={query.reload}
      />
      {query.data && (
        <>
          <p className="admin-metric">{query.data.meta.total}</p>
          <ul>
            {query.data.data.map((order) => (
              <li key={order.order_id}>
                <Button asChild variant="secondary">
                  <Link to={adminOrderDetailPath(order.order_id)}>
                    {order.order_code}
                    {showAmounts && <span>{order.total.toLocaleString('vi-VN')}₫</span>}
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
          <Button asChild variant="secondary">
            <Link className="mt-4" to={`${ADMIN_PATHS.orders}?status=PENDING`}>
              Xem tất cả đơn chờ
            </Link>
          </Button>
        </>
      )}
    </article>
  );
}
function DraftReceipts() {
  const query = useRemoteQuery(
    useCallback(
      () => goodsReceiptApi.listReceipts({ receipt_status: 'DRAFT', page: 1, page_size: 5 }),
      [],
    ),
  );
  return (
    <article className="admin-work-card">
      <h2>Phiếu nhập nháp</h2>
      <QueryFeedback
        loading={query.loading}
        error={query.error}
        empty={query.data?.data.length === 0}
        onRetry={query.reload}
      />
      {query.data && (
        <>
          <p className="admin-metric">{query.data.meta.total}</p>
          <p>Các phiếu đang chờ kiểm tra và xác nhận nhập kho.</p>
          <Button asChild variant="secondary">
            <Link className="mt-4" to={`${ADMIN_PATHS.inward}?status=DRAFT`}>
              Kiểm tra phiếu nháp
            </Link>
          </Button>
        </>
      )}
    </article>
  );
}
export function AdminWorkQueue({
  modules,
  showOrderAmounts = true,
}: {
  modules: readonly string[];
  showOrderAmounts?: boolean;
}) {
  return (
    <section aria-label="Công việc cần xử lý" className="grid gap-4 md:grid-cols-2">
      {modules.includes('orders') && <PendingOrders showAmounts={showOrderAmounts} />}
      {modules.includes('inward') && <DraftReceipts />}
    </section>
  );
}

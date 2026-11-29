import { useOperationalReport } from '@/features/report/hooks/useOperationalReport';
import { Link } from 'react-router-dom';
import { adminOrderDetailPath, adminProductDetailPath } from '../../../shared/navigation/paths';
import { PaginationControls } from '../../../shared/components/PaginationControls';
import { QueryFeedback } from '../../../shared/components/QueryFeedback';
import { formatVietnamDateTime } from '../../../shared/utils/formatVietnamDateTime';
import { Button } from '../../../shared/ui/button';
import { Label } from '../../../shared/ui/label';
import { NativeSelect } from '../../../shared/ui/native-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../shared/ui/table';
import { adminOrderStatusLabel } from '../../orders/model/orderLabels';

const outcomeStatuses = ['CANCELLED', 'DELIVERY_FAILED', 'RETURNED'] as const;

export function OperationalReportPanel({
  from,
  to,
  canReadOrders,
  canReadCatalog,
}: {
  from: string;
  to: string;
  canReadOrders: boolean;
  canReadCatalog: boolean;
}) {
  const { status, setStatus, setPage, setSlowPage, metrics, orders, slow, data } =
    useOperationalReport(from, to);
  return (
    <section
      className="min-w-0 space-y-5 border bg-white p-5"
      aria-label="Chỉ tiêu vận hành và dữ liệu đối chiếu"
    >
      <h2 className="font-serif text-2xl">Hiệu quả vận hành</h2>
      <p className="text-sm">
        Kỳ đặt đơn: {from} – {to}, Asia/Ho_Chi_Minh. Giá trị đơn trung bình gồm mọi đơn đặt trong
        kỳ, làm tròn VND. Tỷ lệ là trạng thái hiện tại của các đơn đó, không phải số lần chuyển
        trạng thái.
      </p>
      <QueryFeedback loading={metrics.loading} error={metrics.error} onRetry={metrics.reload} />
      {data && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border p-3">
            <h3>Giá trị đơn trung bình</h3>
            <p>
              {data.average_order_value.toLocaleString('vi-VN')}₫ / {data.placed_orders} đơn
            </p>
          </div>
          {outcomeStatuses.map((value) => (
            <Button
              variant="secondary"
              type="button"
              key={value}
              className="flex-col"
              onClick={() => {
                setStatus(value);
                setPage(1);
              }}
            >
              <h3>Tỷ lệ {adminOrderStatusLabel(value)}</h3>
              <p>
                {((data.status_rates_bps[value] ?? 0) / 100).toLocaleString('vi-VN')}% · Xem đơn
                nguồn
              </p>
            </Button>
          ))}
        </div>
      )}
      <Label>
        Đối chiếu đơn trong kỳ
        <NativeSelect
          variant="default"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả đơn</option>
          {outcomeStatuses.map((value) => (
            <option key={value} value={value}>
              {adminOrderStatusLabel(value)}
            </option>
          ))}
        </NativeSelect>
      </Label>
      <QueryFeedback loading={orders.loading} error={orders.error} onRetry={orders.reload} />
      <div className="overflow-x-auto">
        <Table className="w-full text-left text-sm">
          <TableHeader>
            <TableRow>
              <TableHead>Đơn</TableHead>
              <TableHead>Đặt lúc</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Tổng VND</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(orders.data?.data ?? []).map((order) => (
              <TableRow key={order.order_id}>
                <TableCell>
                  {canReadOrders ? (
                    <Link className="underline" to={adminOrderDetailPath(order.order_id)}>
                      {order.order_code}
                    </Link>
                  ) : (
                    order.order_code
                  )}
                </TableCell>
                <TableCell>{formatVietnamDateTime(order.created_at)}</TableCell>
                <TableCell>{adminOrderStatusLabel(order.status)}</TableCell>
                <TableCell>{order.total_amount.toLocaleString('vi-VN')}₫</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {orders.data?.data.length === 0 && <p>Không có đơn phù hợp trong kỳ.</p>}
      <PaginationControls meta={orders.data?.meta} loading={orders.loading} onPage={setPage} />
      <h3 className="font-serif text-xl">Hàng còn tồn, không bán trong 10 ngày</h3>
      <p className="text-sm">
        {'Tồn kho hiện tại; chỉ tính bán thành công ở trạng thái hoàn tất, đã thu COD. Cửa sổ '}
        {data?.slow_moving_from ?? '…'}
        {' – '}
        {data?.slow_moving_to ?? '…'}
        {' (10 ngày lịch đến hôm nay), độc lập kỳ đặt đơn phía trên. Tổng '}
        {data?.slow_moving_products ?? '…'}
        {' sản phẩm.'}
      </p>
      <QueryFeedback loading={slow.loading} error={slow.error} onRetry={slow.reload} />
      <div className="overflow-x-auto">
        <Table className="w-full text-left text-sm">
          <TableHeader>
            <TableRow>
              <TableHead>Sản phẩm</TableHead>
              <TableHead>Tồn</TableHead>
              <TableHead>Lần bán thành công gần nhất</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(slow.data?.data ?? []).map((product) => (
              <TableRow key={product.product_id}>
                <TableCell>
                  {canReadCatalog ? (
                    <Link className="underline" to={adminProductDetailPath(product.product_id)}>
                      {product.sku} · {product.name}
                    </Link>
                  ) : (
                    `${product.sku} · ${product.name ?? ''}`
                  )}
                </TableCell>
                <TableCell>{product.quantity_on_hand}</TableCell>
                <TableCell>
                  {product.last_sale_at
                    ? formatVietnamDateTime(product.last_sale_at)
                    : 'Chưa có lần bán thành công'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {slow.data?.data.length === 0 && <p>Không có hàng bán chậm trong cửa sổ 10 ngày.</p>}
      <PaginationControls meta={slow.data?.meta} loading={slow.loading} onPage={setSlowPage} />
    </section>
  );
}

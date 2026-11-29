import { Label } from '../../shared/ui/label';
import { Input } from '../../shared/ui/input';
import { NativeSelect } from '../../shared/ui/native-select';
import { Button } from '../../shared/ui/button';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../shared/ui/table';
import { OrderStatusBadge } from '../../features/orders/components/OrderStatusBadge';
import { PaginationControls } from '../../shared/components/PaginationControls';
import { useSearchParams } from 'react-router-dom';
import { formatVietnamDateTime } from '../../shared/time/formatVietnamDateTime';
import { adminOrderStatusLabel } from '../../features/orders/model/orderLabels';
import { useCallback } from 'react';
import { useRemoteQuery } from '../../shared/hooks/useRemoteQuery';
import { QueryFeedback } from '../../shared/components/QueryFeedback';
import React from 'react';
import { adminOrderService } from '../../features/orders/api/adminService';
import type { OrderStatus, PaymentStatus } from '../../features/orders/types';

interface Props {
  onSelectOrder: (orderId: number) => void;
}

const orderStatuses: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'SHIPPING',
  'COMPLETED',
  'DELIVERY_FAILED',
  'CANCELLED',
  'RETURNED',
];

const paymentStatuses: PaymentStatus[] = ['UNPAID', 'PAID', 'REFUNDED'];

export const AdminOrdersView: React.FC<Props> = ({ onSelectOrder }) => {
  const [params, setParams] = useSearchParams();
  const orderCode = params.get('q') ?? '';
  const status = orderStatuses.find((value) => value === params.get('status')) ?? '';
  const paymentStatus = paymentStatuses.find((value) => value === params.get('payment')) ?? '';
  const createdFrom = params.get('created_from') ?? '';
  const createdTo = params.get('created_to') ?? '';
  const validTime = (value: string) => !value || Number.isFinite(Date.parse(value));
  const dateFiltersValid =
    validTime(createdFrom) &&
    validTime(createdTo) &&
    (!createdFrom || !createdTo || Date.parse(createdFrom) <= Date.parse(createdTo));
  const rawPage = Number(params.get('page'));
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const filter = (key: string, value: string) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== 'page') next.delete('page');
      return next;
    });
  const setOrderCode = (value: string) => filter('q', value);
  const setStatus = (value: string) => filter('status', value);
  const setPaymentStatus = (value: string) => filter('payment', value);
  const setPage = (value: number) => filter('page', String(value));
  const list = useRemoteQuery(
    useCallback(
      () =>
        dateFiltersValid
          ? adminOrderService.list({
              order_code: orderCode.trim() || undefined,
              order_status: status || undefined,
              payment_status: paymentStatus || undefined,
              created_from: createdFrom || undefined,
              created_to: createdTo || undefined,
              page,
              page_size: 20,
            })
          : Promise.resolve(null),
      [orderCode, status, paymentStatus, page, createdFrom, createdTo, dateFiltersValid],
    ),
  );
  const { data, loading, error } = list;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1B5038]">
          Xử lý đơn hàng
        </p>
        <h1 className="mt-1 font-serif text-2xl font-bold text-[#0B2419]">Đơn hàng</h1>
        <p className="mt-1 text-sm text-[#606863]">
          Theo dõi đơn hàng, kiểm tra thanh toán và xử lý từng bước giao hàng.
        </p>
      </div>

      <div className="grid gap-3 rounded-lg border border-[#E2E5DE] bg-white p-4 md:grid-cols-3">
        <Label className="space-y-1">
          <span className="text-xs font-semibold">Mã đơn</span>
          <Input
            className="w-full"
            variant="compact"
            value={orderCode}
            onChange={(event) => {
              setOrderCode(event.target.value);
            }}

            placeholder="ORD-..."
          />
        </Label>
        <Label className="space-y-1">
          <span className="text-xs font-semibold">Trạng thái đơn</span>
          <NativeSelect
            className="w-full"
            variant="compact"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as OrderStatus | '');
            }}
          >
            <option value="">Tất cả</option>
            {orderStatuses.map((item) => (
              <option key={item} value={item}>
                {adminOrderStatusLabel(item)}
              </option>
            ))}
          </NativeSelect>
        </Label>
        <Label className="space-y-1">
          <span className="text-xs font-semibold">Thanh toán</span>
          <NativeSelect
            className="w-full"
            variant="compact"
            value={paymentStatus}
            onChange={(event) => {
              setPaymentStatus(event.target.value as PaymentStatus | '');
            }}
          >
            <option value="">Tất cả</option>
            {paymentStatuses.map((item) => (
              <option key={item} value={item}>
                {adminOrderStatusLabel(item)}
              </option>
            ))}
          </NativeSelect>
        </Label>
      </div>

      {(createdFrom || createdTo) && (
        <p className="admin-state">
          Lọc theo ngày tạo (UTC): {createdFrom || 'Không giới hạn'} →{' '}
          {createdTo || 'Không giới hạn'}
          {!dateFiltersValid && <strong> · Khoảng thời gian không hợp lệ.</strong>}{' '}
          <Button
            variant="secondary"
            type="button"

            onClick={() =>
              setParams((current) => {
                const next = new URLSearchParams(current);
                next.delete('created_from');
                next.delete('created_to');
                next.delete('page');
                return next;
              })
            }
          >
            Bỏ lọc thời gian
          </Button>
        </p>
      )}
      {!dateFiltersValid ? (
        <QueryFeedback error="Khoảng thời gian không hợp lệ. Bỏ lọc thời gian để tiếp tục." />
      ) : loading ? (
        <div className="rounded-lg border border-[#E2E5DE] bg-white p-10 text-center text-sm text-[#606863]">
          Đang tải đơn hàng...
        </div>
      ) : error ? (
        <QueryFeedback error={error} onRetry={list.reload} />
      ) : !data || data.data.length === 0 ? (
        <div className="rounded-lg border border-[#E2E5DE] bg-white p-10 text-center text-sm">
          Không có đơn hàng phù hợp.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#E2E5DE] bg-white">
          <Table className="min-w-full text-left text-sm">
            <TableHeader className="bg-[#F5F6F2] text-xs uppercase tracking-wide text-[#606863]">
              <TableRow>
                <TableHead className="px-4 py-3">Mã đơn</TableHead>
                <TableHead className="px-4 py-3">Trạng thái</TableHead>
                <TableHead className="px-4 py-3">Thanh toán</TableHead>
                <TableHead className="px-4 py-3">Tổng</TableHead>
                <TableHead className="px-4 py-3">Ngày tạo</TableHead>
                <TableHead className="px-4 py-3" />
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-[#E2E5DE]">
              {data.data.map((order) => (
                <TableRow key={order.order_id}>
                  <TableCell className="px-4 py-3 font-mono font-semibold">
                    {order.order_code}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <OrderStatusBadge status={order.order_status} />
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <OrderStatusBadge status={order.payment_status} />
                  </TableCell>
                  <TableCell className="px-4 py-3 font-semibold">
                    {order.total.toLocaleString('vi-VN')}₫
                  </TableCell>
                  <TableCell className="px-4 py-3 text-xs text-[#606863]">
                    {formatVietnamDateTime(order.created_at)}
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <Button
                      variant="secondary"
                      type="button"
                      onClick={() => onSelectOrder(order.order_id)}
                    >
                      Chi tiết
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {data && data.meta.total_pages > 1 && (
        <PaginationControls meta={data.meta} loading={loading} onPage={setPage} />
      )}
    </div>
  );
};

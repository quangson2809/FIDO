import { useAdminOrderDetail } from '@/features/orders/hooks/useAdminOrderDetail';
import React from 'react';
import { OrderOperationsPanel } from '../../features/orders/components/OrderOperationsPanel';
import { OrderProgress } from '../../features/orders/components/OrderProgress';
import { OrderStatusBadge } from '../../features/orders/components/OrderStatusBadge';
import {
  adminOrderActionLabels as actionLabel,
  adminOrderStatusLabel,
} from '../../features/orders/model/orderLabels';
import { resolveImageUrl } from '../../services/media/imageUrl';
import { formatVietnamDateTime } from '../../shared/time/formatVietnamDateTime';
import { Button } from '../../shared/ui/button';
import { Label } from '../../shared/ui/label';
import { Textarea } from '../../shared/ui/textarea';

interface Props {
  orderId: number;
  onBack: () => void;
}

export const AdminOrderDetailView: React.FC<Props> = ({ orderId, onBack }) => {
  const {
    order,
    loading,
    busy,
    error,
    reason,
    setReason,
    setRevision,
    can,
    runOrderAction,
    collectCod,
    acceptReturn,
  } = useAdminOrderDetail(orderId);
  if (loading)
    return (
      <div className="rounded-lg border border-[#E2E5DE] bg-white p-10 text-center text-sm">
        Đang tải chi tiết đơn...
      </div>
    );
  if (!order)
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error ?? 'Không tìm thấy đơn hàng.'}
          <Button
            variant="secondary"
            type="button"
            onClick={() => setRevision((value) => value + 1)}
          >
            Thử lại
          </Button>
        </div>
        <Button variant="secondary" type="button" onClick={onBack}>
          Quay lại
        </Button>
      </div>
    );

  const showCollectCod =
    can('ORDER_PAYMENT') &&
    order.order_status === 'SHIPPING' &&
    order.payment.payment_status === 'UNPAID';
  const showReturn =
    can('ORDER_AFTER_SALES') &&
    can('ORDER_PAYMENT') &&
    order.order_status === 'COMPLETED' &&
    order.payment.payment_status === 'PAID';

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-[#E2E5DE] bg-white p-5">
        <div>
          <Button variant="secondary" type="button" onClick={onBack} className="mb-3">
            ← Danh sách đơn
          </Button>
          <p className="font-mono text-sm text-[#606863]">{order.order_code}</p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-[#0B2419]">Chi tiết đơn hàng</h1>
          <p className="mt-1 text-xs text-[#606863]">
            Tạo: {formatVietnamDateTime(order.created_at)} · Cập nhật:{' '}
            {formatVietnamDateTime(order.updated_at)}
          </p>
        </div>
        <div className="text-right">
          <span className="inline-block bg-[#FAF4DF] px-3 py-2 text-xs font-bold">
            <OrderStatusBadge status={order.order_status} />
          </span>
          <p className="mt-2 text-xs">
            Thanh toán: {adminOrderStatusLabel(order.payment.payment_status)}
          </p>
        </div>
      </div>

      <OrderProgress status={order.order_status} />
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <section className="rounded-lg border border-[#E2E5DE] bg-white p-5">
            <h2 className="font-serif text-xl font-bold">Sản phẩm</h2>
            <div className="mt-4 divide-y divide-[#E2E5DE]">
              {order.items.map((item) => {
                const image = resolveImageUrl(item.image_url);
                return (
                  <div key={item.order_item_id} className="flex gap-4 py-4">
                    <div className="h-24 w-16 shrink-0 bg-[#F5F6F2]">
                      {image && (
                        <img
                          src={image}
                          alt={item.product_name}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{item.product_name}</p>
                      <p className="mt-1 text-xs text-[#606863]">SKU {item.sku ?? '—'}</p>
                      <p className="mt-2 text-sm">
                        {item.quantity} × {item.unit_price.toLocaleString('vi-VN')}₫
                      </p>
                    </div>
                    <strong className="text-sm">{item.line_total.toLocaleString('vi-VN')}₫</strong>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg border border-[#E2E5DE] bg-white p-5">
            <h2 className="font-serif text-xl font-bold">Người nhận</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#606863]">Họ tên</dt>
                <dd>{order.recipient.name ?? '—'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#606863]">Điện thoại</dt>
                <dd>{order.recipient.phone}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#606863]">Email</dt>
                <dd>{order.recipient.email ?? '—'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#606863]">Địa chỉ</dt>
                <dd className="max-w-lg text-right">{order.recipient.address}</dd>
              </div>
            </dl>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-lg border border-[#E2E5DE] bg-white p-5">
            <h2 className="font-serif text-xl font-bold">Tổng tiền</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt>Tạm tính</dt>
                <dd>{order.subtotal.toLocaleString('vi-VN')}₫</dd>
              </div>
              <div className="flex justify-between">
                <dt>Giảm</dt>
                <dd>-{order.discount.toLocaleString('vi-VN')}₫</dd>
              </div>
              <div className="flex justify-between">
                <dt>Phí giao</dt>
                <dd>{order.shipping_fee.toLocaleString('vi-VN')}₫</dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E5DE] pt-3 text-base font-bold">
                <dt>Tổng</dt>
                <dd>{order.total.toLocaleString('vi-VN')}₫</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-lg border border-[#E2E5DE] bg-white p-5">
            <h2 className="font-serif text-xl font-bold">Xử lý đơn hàng</h2>
            <Label className="mt-4 block space-y-1">
              <span className="text-xs font-semibold">Lý do / ghi chú thao tác</span>
              <Textarea
                className="w-full"
                variant="compact"
                disabled={busy}
                rows={2}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </Label>
            <div className="mt-4 flex flex-wrap gap-2">
              {order.allowed_actions.map((action) => (
                <Button
                  variant="ghost"
                  key={action}
                  type="button"
                  disabled={busy}
                  onClick={() => void runOrderAction(action)}
                  className={
                    action === 'CANCEL' || action === 'MARK_DELIVERY_FAILED'
                      ? 'action-danger'
                      : 'action-primary'
                  }
                >
                  {actionLabel[action]}
                </Button>
              ))}
              {order.allowed_actions.length === 0 && (
                <p className="text-xs text-[#606863]">
                  Hiện không có thao tác chuyển trạng thái phù hợp với đơn hàng và quyền của bạn.
                </p>
              )}
            </div>
          </section>

          {(showCollectCod || showReturn) && (
            <section className="rounded-lg border border-[#E2E5DE] bg-white p-5">
              <h2 className="font-serif text-xl font-bold">Thanh toán & trả hàng</h2>
              <dl className="mt-4 space-y-2 text-sm">
                <div>Phải thu: {order.payment.amount_due.toLocaleString('vi-VN')}₫</div>
                <div>Đã thu: {order.payment.amount_received.toLocaleString('vi-VN')}₫</div>
                <div>Đã hoàn: {order.payment.amount_refunded.toLocaleString('vi-VN')}₫</div>
              </dl>
              <div className="mt-4 space-y-2">
                {showCollectCod && (
                  <Button
                    variant="default"
                    type="button"
                    disabled={busy}
                    onClick={() => void collectCod()}
                    className="w-full"
                  >
                    Hoàn tất giao hàng & thu COD
                  </Button>
                )}
                {showReturn && (
                  <Button
                    variant="secondary"
                    type="button"
                    disabled={busy || !reason.trim()}
                    onClick={() => void acceptReturn()}
                    className="w-full"
                  >
                    Tiếp nhận trả hàng
                  </Button>
                )}
              </div>
              {showReturn && (
                <p className="mt-2 text-[11px] text-[#606863]">
                  Nhập lý do trả hàng và chỉ xác nhận khi đã hoàn tiền toàn bộ. Hệ thống kiểm tra
                  thời hạn 2 ngày kể từ khi giao hàng; không tự động nhập lại kho.
                </p>
              )}
            </section>
          )}
        </aside>
      </div>
      {order && (
        <OrderOperationsPanel
          key={`${order.order_id}/${order.order_status}`}
          order={order}
          canReceive={can('INVENTORY_WRITE')}
        />
      )}
    </div>
  );
};

import type { OrderStatus, PaymentStatus } from '../types';
export const customerOrderLabels: Record<OrderStatus, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  PREPARING: 'Đang chuẩn bị',
  SHIPPING: 'Đang giao',
  COMPLETED: 'Hoàn tất',
  DELIVERY_FAILED: 'Giao thất bại',
  CANCELLED: 'Đã hủy',
  RETURNED: 'Đã trả hàng',
};
export const customerPaymentLabels: Record<PaymentStatus, string> = {
  UNPAID: 'Chưa thanh toán',
  PAID: 'Đã thanh toán',
  REFUNDED: 'Đã hoàn tiền',
};

export const adminPaymentLabels: Record<PaymentStatus, string> = {
  UNPAID: 'Chưa thu tiền',
  PAID: 'Đã thu tiền',
  REFUNDED: 'Đã hoàn tiền',
};
const adminLabels: Record<string, string> = { ...customerOrderLabels, ...adminPaymentLabels };
export const adminOrderStatusLabel = (status: string): string => adminLabels[status] ?? status;
export const orderStatusTone = (status: string): 'muted' | 'pending' | 'active' =>
  ['CANCELLED', 'DELIVERY_FAILED'].includes(status)
    ? 'muted'
    : ['PENDING', 'UNPAID', 'PREPARING'].includes(status)
      ? 'pending'
      : 'active';

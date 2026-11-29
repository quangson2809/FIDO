import type { PaginationMeta } from '../../../types/api';

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'SHIPPING'
  | 'COMPLETED'
  | 'DELIVERY_FAILED'
  | 'CANCELLED'
  | 'RETURNED';

export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';

export interface OrderSummaryDto {
  order_id: number;
  order_code: string;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  image_url: string | null;
  total: number;
  created_at: string;
  completed_at: string | null;
  returned_at: string | null;
}

export interface OrderItemDto {
  order_item_id: number;
  product_id: number;
  product_name: string;
  image_url: string | null;
  sku: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  discount_amount: number;
  attribute_snapshot: string;
}

export interface RecipientDto {
  name: string;
  phone: string;
  email: string | null;
  address: string;
}

export interface PaymentPublicDto {
  payment_status: PaymentStatus;
  amount_due: number;
  amount_received: number;
  amount_refunded: number;
}

export interface PaymentAdminDto extends PaymentPublicDto {
  collected_by_account_id: number | null;
  collected_at: string | null;
  refunded_by_account_id: number | null;
  refunded_at: string | null;
}

export interface OrderCustomerDetailDto {
  order_id: number;
  order_code: string;
  order_status: OrderStatus;
  recipient: RecipientDto;
  items: OrderItemDto[];
  subtotal: number;
  discount: number;
  shipping_fee: number;
  total: number;
  payment: PaymentPublicDto;
  completed_at: string | null;
  returned_at: string | null;
  created_at: string;
  updated_at: string;
  allowed_actions: 'CANCEL'[];
}

export interface OrderListQuery {
  order_status?: OrderStatus;
  page?: number;
  page_size?: number;
}

export interface OrderPage {
  items: OrderSummaryDto[];
  meta: PaginationMeta;
}

export interface CheckoutRequest {
  recipient_name: string;
  recipient_phone: string;
  province: string;
  district: string;
  ward: string;
  address_line: string;
  voucher_code: string | null;
  confirmation_token?: string;
}

export interface CheckoutItemDto {
  product_id: number;
  quantity: number;
  product_name: string;
  thumbnail: string | null;
  sku: string;
  unit_price: number;
  discount_amount: number;
  line_total: number;
  available_quantity: number;
}

export interface VoucherDto {
  voucher_id: number;
  code: string;
}

export interface CheckoutQuoteDto {
  confirmation_token?: string;
  items: CheckoutItemDto[];
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  total_amount: number;
  voucher: VoucherDto | null;
}

export interface OrderConfirmationDto {
  order_id: number;
  order_code: string;
  order_status: OrderStatus;
  payment: PaymentPublicDto;
  subtotal: number;
  discount: number;
  shipping_fee: number;
  total: number;
  recipient: RecipientDto;
  created_at: string;
}

export type AdminOrderAction =
  | 'CONFIRM'
  | 'START_PREPARING'
  | 'DISPATCH'
  | 'MARK_DELIVERY_FAILED'
  | 'RETRY_DELIVERY'
  | 'CANCEL';

export type PaymentAction = 'COMPLETE_DELIVERY_AND_COLLECT_COD';

export interface AdminOrderDetailDto {
  order_id: number;
  order_code: string;
  order_status: OrderStatus;
  recipient: RecipientDto;
  items: OrderItemDto[];
  subtotal: number;
  discount: number;
  shipping_fee: number;
  total: number;
  completed_at: string | null;
  returned_at: string | null;
  created_at: string;
  updated_at: string;
  customer_account_id: number | null;
  voucher_id: number | null;
  payment: PaymentAdminDto;
  allowed_actions: AdminOrderAction[];
}

export interface AdminOrderListQuery {
  order_code?: string;
  order_status?: OrderStatus;
  payment_status?: PaymentStatus;
  created_from?: string;
  created_to?: string;
  page?: number;
  page_size?: number;
}

export interface OrderActionInput {
  action: AdminOrderAction;
  reason: string | null;
}

export interface AfterSalesReturnInput {
  action: 'RETURN_AND_REFUND_FULL';
  reason: string;
}

export interface OrderService {
  getOrders(query?: OrderListQuery): Promise<OrderPage>;
  getOrder(orderId: number | string): Promise<OrderCustomerDetailDto>;
  cancelOrder(orderId: number | string): Promise<OrderCustomerDetailDto>;
}

export interface CheckoutService {
  quote(request: CheckoutRequest): Promise<CheckoutQuoteDto>;
  createOrder(request: CheckoutRequest, idempotencyKey: string): Promise<OrderConfirmationDto>;
}

export interface ReturnReceiptLine {
  order_item_id: number;
  received_quantity: number;
  sellable_quantity: number;
  condition_code: string;
  disposition: string;
}

export interface ReturnReceipt {
  id: number;
  received_by: number;
  reason: string;
  created_at: string;
  items: ReturnReceiptLine[];
}

export interface OrderOperation {
  id: number;
  actor_account_id: number | null;
  action: string;
  created_at: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}

export interface ReceiveReturnInput {
  source_operation_id: string;
  reason: string;
  items: Pick<ReturnReceiptLine, 'order_item_id' | 'received_quantity' | 'sellable_quantity'>[];
}

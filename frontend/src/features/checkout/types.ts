import type { OrderConfirmationDto } from '../orders/types';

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

export interface CheckoutService {
  quote(request: CheckoutRequest): Promise<CheckoutQuoteDto>;
  createOrder(request: CheckoutRequest, idempotencyKey: string): Promise<OrderConfirmationDto>;
}

export interface RecipientDraft {
  recipientName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  addressLine: string;
}

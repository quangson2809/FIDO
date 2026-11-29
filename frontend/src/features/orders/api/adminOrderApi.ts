import type { ApiListResponse, ApiResponse } from '../../../shared/api/types';
import { apiClient } from '../../../shared/api/apiClient';
import type {
  AdminOrderDetailDto,
  AdminOrderListQuery,
  AfterSalesReturnInput,
  OrderActionInput,
  OrderSummaryDto,
  PaymentAction,
  OrderOperation,
  ReceiveReturnInput,
  ReturnReceipt,
} from '../types';

export const adminOrderService = {
  async listReturnReceipts(orderId: number) {
    const result = await apiClient.get<ApiResponse<ReturnReceipt[]>>(
      `/admin/orders/${orderId}/return-receipts`,
    );
    return result.data;
  },

  async listHistory(orderId: number) {
    const result = await apiClient.get<ApiResponse<OrderOperation[]>>(
      `/admin/orders/${orderId}/history`,
    );
    return result.data;
  },

  async receiveReturn(orderId: number, input: ReceiveReturnInput) {
    await apiClient.post(`/admin/orders/${orderId}/return-receipts`, input);
  },

  async list(query: AdminOrderListQuery = {}) {
    const response = await apiClient.get<ApiListResponse<OrderSummaryDto>>('/admin/orders', {
      params: query,
    });
    return response;
  },

  async get(orderId: number) {
    const response = await apiClient.get<ApiResponse<AdminOrderDetailDto>>(
      `/admin/orders/${orderId}`,
    );
    return response.data;
  },

  async action(orderId: number, input: OrderActionInput) {
    const response = await apiClient.post<ApiResponse<AdminOrderDetailDto>>(
      `/admin/orders/${orderId}/actions`,
      input,
    );
    return response.data;
  },

  async paymentAction(orderId: number, action: PaymentAction) {
    const response = await apiClient.post<ApiResponse<AdminOrderDetailDto>>(
      `/admin/orders/${orderId}/payment-actions`,
      { action },
    );
    return response.data;
  },

  async returnOrder(orderId: number, input: AfterSalesReturnInput) {
    const response = await apiClient.post<ApiResponse<AdminOrderDetailDto>>(
      `/admin/orders/${orderId}/after-sales`,
      input,
    );
    return response.data;
  },
};

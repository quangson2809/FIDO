import type { ApiListResponse, ApiResponse } from '../../../shared/api/types';
import { API_MODE } from '../../../shared/config/env';
import { apiClient } from '../../../shared/api/apiClient';
import type {
  OrderCustomerDetailDto,
  OrderListQuery,
  OrderPage,
  OrderService,
  OrderSummaryDto,
} from '../types';

const emptyOrderPage: OrderPage = {
  items: [],
  meta: { page: 1, page_size: 20, total: 0, total_pages: 0 },
};

const mockOrderService: OrderService = {
  async getOrders() {
    return emptyOrderPage;
  },
  async getOrder(orderId) {
    throw new Error(`Chưa cấu hình đơn hàng mẫu ${orderId}`);
  },
  async cancelOrder(orderId) {
    throw new Error(`Chưa cấu hình đơn hàng mẫu ${orderId}`);
  },
};

const realOrderService: OrderService = {
  async getOrders(query: OrderListQuery = {}) {
    const response = await apiClient.get<ApiListResponse<OrderSummaryDto>>('/me/orders', {
      params: query,
    });
    return { items: response.data, meta: response.meta };
  },
  async getOrder(orderId) {
    const response = await apiClient.get<ApiResponse<OrderCustomerDetailDto>>(
      `/me/orders/${orderId}`,
    );
    return response.data;
  },
  async cancelOrder(orderId) {
    const response = await apiClient.post<ApiResponse<OrderCustomerDetailDto>>(
      `/me/orders/${orderId}/cancel`,
    );
    return response.data;
  },
};

export const orderService = API_MODE === 'mock' ? mockOrderService : realOrderService;

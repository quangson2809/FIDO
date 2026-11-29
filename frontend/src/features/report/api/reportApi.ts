import { apiClient } from '../../../shared/api/apiClient';
import type { ApiListResponse, ApiResponse } from '../../../shared/api/types';
import type { OperationalMetrics, OperationalOrderRow, ReportRange, SlowMovingProduct, TrendQuery } from '../types';
import { parseOverview, parseSales, parseOrders, parseProducts } from './parseReport';

function requireList<T>(result: ApiListResponse<T>): ApiListResponse<T> {
  if (!Array.isArray(result.data) || !result.meta) {
    throw new TypeError('Danh sách đối chiếu chưa hợp lệ. Vui lòng tải lại.');
  }
  return result;
}

export const reportService = {
  async getOperationalMetrics(from: string, to: string) {
    const { data } = await apiClient.get<ApiResponse<OperationalMetrics>>(
      '/admin/reports/operations',
      { params: { from, to } },
    );
    if (!data || !Number.isSafeInteger(data.average_order_value) ||
        !Number.isSafeInteger(data.placed_orders) || !data.status_rates_bps) {
      throw new TypeError('Dữ liệu chỉ tiêu vận hành chưa hợp lệ. Vui lòng tải lại.');
    }
    return data;
  },

  async listOperationalOrders(from: string, to: string, status: string, page: number) {
    return requireList(await apiClient.get<ApiListResponse<OperationalOrderRow>>(
      '/admin/reports/operations/orders',
      { params: { from, to, status: status || undefined, page, page_size: 10 } },
    ));
  },

  async listSlowMovingProducts(page: number) {
    return requireList(await apiClient.get<ApiListResponse<SlowMovingProduct>>(
      '/admin/reports/operations/slow-moving',
      { params: { page, page_size: 10 } },
    ));
  },

  async getOverview(from: string, to: string) {
    const response = await apiClient.get<ApiResponse<unknown>>('/admin/reports/overview', {
      params: { from, to },
    });
    return parseOverview(response.data);
  },
  async getSalesTrend(query: TrendQuery) {
    const response = await apiClient.get<ApiResponse<unknown>>('/admin/reports/sales-trend', {
      params: query,
    });
    return parseSales(response.data);
  },
  async getOrdersTrend(query: TrendQuery) {
    const response = await apiClient.get<ApiResponse<unknown>>('/admin/reports/orders-trend', {
      params: query,
    });
    return parseOrders(response.data);
  },
  async getProductPerformance(query: ReportRange, limit = 10) {
    const response = await apiClient.get<ApiResponse<unknown>>(
      '/admin/reports/product-performance',
      { params: { ...query, limit } },
    );
    return parseProducts(response.data);
  },
};

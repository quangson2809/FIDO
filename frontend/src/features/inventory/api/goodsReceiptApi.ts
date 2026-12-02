import { apiClient } from '../../../shared/api/apiClient';
import type { ApiListResponse, ApiResponse } from '../../../shared/api/types';
import type {
  GoodsReceiptAction,
  GoodsReceiptCreateInput,
  GoodsReceiptDetailDto,
  GoodsReceiptPatchInput,
  GoodsReceiptQuery,
  GoodsReceiptSummaryDto,
} from '../types';

export const goodsReceiptApi = {
  listReceipts(query: GoodsReceiptQuery = {}) {
    return apiClient.get<ApiListResponse<GoodsReceiptSummaryDto>>('/admin/goods-receipts', {
      params: query,
    });
  },
  async getReceipt(receiptId: number): Promise<GoodsReceiptDetailDto> {
    const response = await apiClient.get<ApiResponse<GoodsReceiptDetailDto>>(
      `/admin/goods-receipts/${receiptId}`,
    );
    return response.data;
  },
  async createReceipt(input: GoodsReceiptCreateInput): Promise<GoodsReceiptDetailDto> {
    const response = await apiClient.post<ApiResponse<GoodsReceiptDetailDto>>(
      '/admin/goods-receipts',
      input,
    );
    return response.data;
  },
  async updateReceipt(
    receiptId: number,
    input: GoodsReceiptPatchInput,
  ): Promise<GoodsReceiptDetailDto> {
    const response = await apiClient.patch<ApiResponse<GoodsReceiptDetailDto>>(
      `/admin/goods-receipts/${receiptId}`,
      input,
    );
    return response.data;
  },
  async receiptAction(
    receiptId: number,
    action: GoodsReceiptAction,
  ): Promise<GoodsReceiptDetailDto> {
    const response = await apiClient.post<ApiResponse<GoodsReceiptDetailDto>>(
      `/admin/goods-receipts/${receiptId}/actions`,
      { action },
    );
    return response.data;
  },
};

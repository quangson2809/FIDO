import { apiClient } from '../../../shared/api/apiClient';
import type { ApiResponse } from '../../../shared/api/types';
import type { ReceiptCorrection, Stocktake } from '../types';

export const operationsService = {
  async counts() {
    return (await apiClient.get<ApiResponse<Stocktake[]>>('/admin/stocktakes')).data;
  },
  async createCount(input: {
    source_operation_id: string;
    reason: string;
    items: { product_id: number; counted_quantity: number; expected_version: number }[];
  }) {
    return (await apiClient.post<ApiResponse<Stocktake>>('/admin/stocktakes', input)).data;
  },
  async countAction(id: number, action: 'CONFIRM' | 'CANCEL') {
    return (
      await apiClient.post<ApiResponse<Stocktake>>(`/admin/stocktakes/${id}/actions`, { action })
    ).data;
  },
  async corrections(id: number) {
    return (
      await apiClient.get<ApiResponse<ReceiptCorrection[]>>(
        `/admin/goods-receipts/${id}/corrections`,
      )
    ).data;
  },
  async correct(
    id: number,
    input: {
      source_operation_id: string;
      expected_correction_id: number | null;
      reason: string;
      items: { receipt_item_id: number; corrected_quantity: number; corrected_unit_cost: number }[];
    },
  ) {
    return (
      await apiClient.post<ApiResponse<ReceiptCorrection>>(
        `/admin/goods-receipts/${id}/corrections`,
        input,
      )
    ).data;
  },
};

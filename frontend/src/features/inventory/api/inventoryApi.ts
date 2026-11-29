import { apiClient } from '../../../shared/api/apiClient';
import type { ApiListResponse, ApiResponse } from '../../../shared/api/types';
import type {
  InventoryAdjustmentInput,
  InventoryQuery,
  InventoryRowDto,
  InventoryTransactionDto,
  InventoryTransactionQuery,
} from '../types';

export const inventoryApi = {
  listInventory(query: InventoryQuery = {}) {
    return apiClient.get<ApiListResponse<InventoryRowDto>>('/admin/inventory', { params: query });
  },
  async adjustInventory(input: InventoryAdjustmentInput): Promise<InventoryTransactionDto> {
    const response = await apiClient.post<ApiResponse<InventoryTransactionDto>>(
      '/admin/inventory/adjustments',
      input,
    );
    return response.data;
  },
  listTransactions(query: InventoryTransactionQuery = {}) {
    return apiClient.get<ApiListResponse<InventoryTransactionDto>>(
      '/admin/inventory/transactions',
      { params: query },
    );
  },
};

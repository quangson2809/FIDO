import { apiClient } from '../../../shared/api/apiClient';
import type { ApiListResponse, ApiResponse } from '../../../shared/api/types';
import type { SupplierCreateInput, SupplierDto, SupplierPatchInput, SupplierQuery } from '../types';

export const supplierApi = {
  listSuppliers(query: SupplierQuery = {}) {
    return apiClient.get<ApiListResponse<SupplierDto>>('/admin/suppliers', { params: query });
  },
  async getSupplier(supplierId: number): Promise<SupplierDto> {
    const response = await apiClient.get<ApiResponse<SupplierDto>>(
      `/admin/suppliers/${supplierId}`,
    );
    return response.data;
  },
  async createSupplier(input: SupplierCreateInput): Promise<SupplierDto> {
    const response = await apiClient.post<ApiResponse<SupplierDto>>('/admin/suppliers', input);
    return response.data;
  },
  async updateSupplier(supplierId: number, input: SupplierPatchInput): Promise<SupplierDto> {
    const response = await apiClient.patch<ApiResponse<SupplierDto>>(
      `/admin/suppliers/${supplierId}`,
      input,
    );
    return response.data;
  },
};

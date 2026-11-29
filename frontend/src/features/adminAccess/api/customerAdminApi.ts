import { apiClient } from '../../../shared/api/apiClient';
import type { ApiListResponse, ApiResponse } from '../../../shared/api/types';
import { parseAccountResponse, parseAddressResponse } from '../../auth/api/runtimeContract';
import type { CustomerDetailDto, CustomerSummaryDto } from '../types';

export const customerAdminApi = {
  async changeCustomerStatus(
    id: number,
    status: 'ACTIVE' | 'LOCKED',
    reason: string,
  ): Promise<void> {
    await apiClient.patch('/admin/customers/' + id + '/status', { status, reason });
  },
  async getCustomers(query?: {
    q?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiListResponse<CustomerSummaryDto>> {
    return apiClient.get<ApiListResponse<CustomerSummaryDto>>('/admin/customers', {
      params: query,
    });
  },
  async getCustomer(customerId: number): Promise<CustomerDetailDto> {
    const endpoint = '/admin/customers/' + customerId;
    const response = await apiClient.get<
      ApiResponse<{
        account: unknown;
        addresses: unknown;
        orders: CustomerDetailDto['orders'];
      }>
    >(endpoint);
    if (!Array.isArray(response.data.addresses)) {
      throw new TypeError('GET ' + endpoint + ': danh sách địa chỉ phải là một mảng');
    }
    return {
      account: parseAccountResponse({ data: response.data.account }, 'GET ' + endpoint),
      addresses: response.data.addresses.map((address) =>
        parseAddressResponse({ data: address }, 'GET ' + endpoint),
      ),
      orders: response.data.orders,
    };
  },
};

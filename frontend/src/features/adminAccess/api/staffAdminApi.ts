import { apiClient } from '../../../shared/api/apiClient';
import type { ApiListResponse, ApiResponse } from '../../../shared/api/types';
import { parseAccountResponse, parseRole } from '../../auth/api/runtimeContract';
import type {
  StaffAccountDetailDto,
  StaffAccountSummaryDto,
  StaffCreateInput,
  StaffPatchInput,
} from '../types';
import { staffDetail, type WireRole, type WireStaffDetail } from './parseAdminAccess';

export const staffAdminApi = {
  async getStaff(query?: {
    q?: string;
    role_id?: number;
    page?: number;
    page_size?: number;
  }): Promise<ApiListResponse<StaffAccountSummaryDto>> {
    const endpoint = '/admin/staff-accounts';
    const response = await apiClient.get<
      ApiListResponse<{
        account: unknown;
        roles: WireRole[];
      }>
    >(endpoint, { params: query });
    return {
      ...response,
      data: response.data.map((member) => ({
        ...member,
        account: parseAccountResponse({ data: member.account }, 'GET ' + endpoint),
        roles: member.roles.map((role) => parseRole(role, endpoint, 'role')),
      })),
    };
  },
  async getStaffDetail(accountId: number): Promise<StaffAccountDetailDto> {
    const endpoint = '/admin/staff-accounts/' + accountId;
    const response = await apiClient.get<ApiResponse<WireStaffDetail>>(endpoint);
    return staffDetail(response.data, 'GET ' + endpoint);
  },
  async createStaff(input: StaffCreateInput): Promise<StaffAccountDetailDto> {
    const endpoint = '/admin/staff-accounts';
    const response = await apiClient.post<ApiResponse<WireStaffDetail>>(endpoint, input);
    return staffDetail(response.data, 'POST ' + endpoint);
  },
  async updateStaff(accountId: number, input: StaffPatchInput): Promise<StaffAccountDetailDto> {
    const endpoint = '/admin/staff-accounts/' + accountId;
    const response = await apiClient.patch<ApiResponse<WireStaffDetail>>(endpoint, input);
    return staffDetail(response.data, 'PATCH ' + endpoint);
  },
};

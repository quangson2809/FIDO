import { apiClient } from '../../../shared/api/apiClient';
import type { ApiResponse } from '../../../shared/api/types';
import { parsePermission } from '../../auth/api/runtimeContract';
import type { PermissionDto } from '../../auth/types';
import type {
  AccessControlDto,
  PermissionCreateInput,
  PermissionPatchInput,
  RoleCreateInput,
  RoleDetailDto,
  RolePatchInput,
} from '../types';
import { roleDetail, type WirePermission, type WireRoleDetail } from './parseAdminAccess';

export const accessControlApi = {
  async getAccessControl(): Promise<AccessControlDto> {
    const response =
      await apiClient.get<ApiResponse<{ roles: WireRoleDetail[]; permissions: WirePermission[] }>>(
        '/admin/access-control',
      );
    return {
      roles: response.data.roles.map(roleDetail),
      permissions: response.data.permissions.map((permission) =>
        parsePermission(permission, 'GET /admin/access-control', 'permission'),
      ),
    };
  },
  async getPermissions(): Promise<PermissionDto[]> {
    const response = await apiClient.get<ApiResponse<WirePermission[]>>('/admin/permissions');
    return response.data.map((permission) =>
      parsePermission(permission, 'GET /admin/permissions', 'permission'),
    );
  },
  async createRole(input: RoleCreateInput): Promise<RoleDetailDto> {
    const response = await apiClient.post<ApiResponse<WireRoleDetail>>('/admin/roles', input);
    return roleDetail(response.data);
  },
  async updateRole(roleId: number, input: RolePatchInput): Promise<RoleDetailDto> {
    const response = await apiClient.patch<ApiResponse<WireRoleDetail>>(
      `/admin/roles/${roleId}`,
      input,
    );
    return roleDetail(response.data);
  },
  async deleteRole(roleId: number): Promise<void> {
    await apiClient.delete<void>(`/admin/roles/${roleId}`);
  },
  async createPermission(input: PermissionCreateInput): Promise<PermissionDto> {
    const response = await apiClient.post<ApiResponse<WirePermission>>('/admin/permissions', input);
    return parsePermission(response.data, 'POST /admin/permissions', 'permission');
  },
  async updatePermission(
    permissionId: number,
    input: PermissionPatchInput,
  ): Promise<PermissionDto> {
    const response = await apiClient.patch<ApiResponse<WirePermission>>(
      `/admin/permissions/${permissionId}`,
      input,
    );
    return parsePermission(response.data, 'PATCH /admin/permissions', 'permission');
  },
  async deletePermission(permissionId: number): Promise<void> {
    await apiClient.delete<void>(`/admin/permissions/${permissionId}`);
  },
};

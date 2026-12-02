import { parseAccountResponse, parsePermission, parseRole } from '../../auth/api/runtimeContract';
import type { PermissionDto, RoleDto } from '../../auth/types';
import type { RoleDetailDto, StaffAccountDetailDto } from '../types';

export type WireRole = Omit<RoleDto, 'role_id'> & { id: number };

export type WirePermission = Omit<PermissionDto, 'permission_id'> & { id: number };

export type WireRoleDetail = WireRole & { permissions: WirePermission[] };

export type WireStaffDetail = Omit<StaffAccountDetailDto, 'account' | 'roles' | 'permissions'> & {
  account: unknown;
  roles: WireRole[];
  permissions: WirePermission[];
};

export const roleDetail = (role: WireRoleDetail): RoleDetailDto => ({
  ...parseRole(role, 'Admin RBAC', 'role'),
  permissions: role.permissions.map((permission) =>
    parsePermission(permission, 'Admin RBAC', 'permission'),
  ),
});

export const staffDetail = (member: WireStaffDetail, endpoint: string): StaffAccountDetailDto => ({
  account: parseAccountResponse({ data: member.account }, endpoint),
  roles: member.roles.map((role) => parseRole(role, endpoint, 'role')),
  permissions: member.permissions.map((permission) =>
    parsePermission(permission, endpoint, 'permission'),
  ),
});

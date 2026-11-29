import { accessControlApi } from '@/features/adminAccess/api/accessControlApi';
import { emptyRole, type RoleDraft } from '@/features/adminAccess/model/roleForm';
import type { RoleDetailDto } from '@/features/adminAccess/types';
import { getApiErrorMessage } from '@/services/http/apiError';
import { useDirtyForm } from '@/shared/admin/dirtyFormContext';
import React, { useState } from 'react';
import type { AccessPanelOptions } from '../types';

export function useRoleManagement({
  access,
  busy,
  onBusyChange,
  refreshAccess,
  showToast,
}: AccessPanelOptions) {
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [roleDraft, setRoleDraft] = useState<RoleDraft>(emptyRole);
  const [editingRole, setEditingRole] = useState<RoleDetailDto | null>(null);
  const [editingRoleDraft, setEditingRoleDraft] = useState<RoleDraft>(emptyRole);

  const editDirty = Boolean(
    editingRole &&
    (editingRoleDraft.name !== editingRole.name ||
      editingRoleDraft.description !== (editingRole.description ?? '') ||
      JSON.stringify([...editingRoleDraft.permissionIds].sort()) !==
        JSON.stringify(
          editingRole.permissions.map((permission) => permission.permission_id).sort(),
        )),
  );
  const canDiscard = useDirtyForm(
    editDirty || JSON.stringify(roleDraft) !== JSON.stringify(emptyRole),
  );
  const closeEdit = () => {
    if (!busy && canDiscard()) setEditingRole(null);
  };

  const createRole = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !roleDraft.code.trim() || !roleDraft.name.trim()) return;

    onBusyChange(true);
    setError(null);
    try {
      await accessControlApi.createRole({
        code: roleDraft.code.trim(),
        name: roleDraft.name.trim(),
        description: roleDraft.description.trim() || null,
        permission_ids: roleDraft.permissionIds,
      });
      setRoleDraft(emptyRole);
      await refreshAccess();
      showToast('Đã tạo vai trò.');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể tạo vai trò.'));
    } finally {
      onBusyChange(false);
    }
  };

  const startEdit = (role: RoleDetailDto) => {
    setEditingRole(role);
    setEditingRoleDraft({
      code: role.code,
      name: role.name,
      description: role.description ?? '',
      permissionIds: role.permissions.map((permission) => permission.permission_id),
    });
  };

  const saveRole = async () => {
    if (!editingRole || busy || !editingRoleDraft.name.trim()) return;

    if (
      !window.confirm(
        `Lưu vai trò ${editingRole.code}?\nQuyền hiện tại: ${editingRole.permissions.map((permission) => permission.code).join(', ') || 'Không có'}\nQuyền sau khi lưu: ${
          access.permissions
            .filter((permission) =>
              editingRoleDraft.permissionIds.includes(permission.permission_id),
            )
            .map((permission) => permission.code)
            .join(', ') || 'Không có'
        }\nThay đổi ảnh hưởng đến tài khoản đang dùng vai trò này.`,
      )
    )
      return;
    onBusyChange(true);
    setError(null);
    try {
      await accessControlApi.updateRole(editingRole.role_id, {
        name: editingRoleDraft.name.trim(),
        description: editingRoleDraft.description.trim() || null,
        permission_ids: editingRoleDraft.permissionIds,
      });
      setEditingRole(null);
      await refreshAccess();
      showToast('Đã cập nhật vai trò.');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể cập nhật vai trò.'));
    } finally {
      onBusyChange(false);
    }
  };

  const deleteRole = async (role: RoleDetailDto) => {
    if (
      busy ||
      !window.confirm(
        `Xóa vai trò ${role.code}? Thao tác loại bỏ mục này khỏi danh mục phân quyền; hệ thống sẽ kiểm tra các ràng buộc đang sử dụng.`,
      )
    )
      return;

    onBusyChange(true);
    setError(null);
    try {
      await accessControlApi.deleteRole(role.role_id);
      await refreshAccess();
      showToast('Đã xóa vai trò.');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể xóa vai trò.'));
    } finally {
      onBusyChange(false);
    }
  };

  const filtered = access.roles.filter((role) =>
    [
      role.code,
      role.name,
      role.description ?? '',
      ...role.permissions.map((permission) => `${permission.code} ${permission.name}`),
    ]
      .join(' ')
      .toLocaleLowerCase('vi-VN')
      .includes(search.trim().toLocaleLowerCase('vi-VN')),
  );

  return {
    search,
    setSearch,
    error,
    roleDraft,
    setRoleDraft,
    editingRole,
    editingRoleDraft,
    setEditingRoleDraft,
    closeEdit,
    createRole,
    startEdit,
    saveRole,
    deleteRole,
    filtered,
  };
}

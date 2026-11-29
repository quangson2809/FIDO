import { accessControlApi } from '@/features/adminAccess/api/accessControlApi';
import type { PermissionDto } from '@/features/auth/types';
import { getApiErrorMessage } from '@/services/http/apiError';
import { useDirtyForm } from '@/shared/admin/dirtyFormContext';
import { useState } from 'react';
import type { AccessPanelOptions } from '../types';

interface PermissionDraft {
  code: string;
  name: string;
}

const emptyPermission: PermissionDraft = { code: '', name: '' };

export function usePermissionManagement({
  access,
  busy,
  onBusyChange,
  refreshAccess,
  showToast,
}: AccessPanelOptions) {
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [editingPermission, setEditingPermission] = useState<PermissionDto | null>(null);
  const [editingDraft, setEditingDraft] = useState<PermissionDraft>(emptyPermission);

  const editDirty = Boolean(
    editingPermission &&
    (editingDraft.code !== editingPermission.code || editingDraft.name !== editingPermission.name),
  );
  const canDiscard = useDirtyForm(editDirty);
  const closeEdit = () => {
    if (!busy && canDiscard()) setEditingPermission(null);
  };

  const startEdit = (permission: PermissionDto) => {
    setEditingPermission(permission);
    setEditingDraft({ code: permission.code, name: permission.name });
  };

  const savePermission = async () => {
    if (!editingPermission || busy || !editingDraft.code.trim() || !editingDraft.name.trim())
      return;

    onBusyChange(true);
    setError(null);
    try {
      await accessControlApi.updatePermission(editingPermission.permission_id, {
        name: editingDraft.name.trim(),
      });
      setEditingPermission(null);
      await refreshAccess();
      showToast('Đã cập nhật permission.');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể cập nhật permission.'));
    } finally {
      onBusyChange(false);
    }
  };

  const deletePermission = async (permission: PermissionDto) => {
    if (
      busy ||
      !window.confirm(
        `Xóa quyền ${permission.code}? Thao tác loại bỏ mục này khỏi danh mục phân quyền; hệ thống sẽ kiểm tra các ràng buộc đang sử dụng.`,
      )
    )
      return;

    onBusyChange(true);
    setError(null);
    try {
      await accessControlApi.deletePermission(permission.permission_id);
      await refreshAccess();
      showToast('Đã xóa permission.');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể xóa permission.'));
    } finally {
      onBusyChange(false);
    }
  };

  const filtered = access.permissions.filter((permission) =>
    [permission.code, permission.name]
      .join(' ')
      .toLocaleLowerCase('vi-VN')
      .includes(search.trim().toLocaleLowerCase('vi-VN')),
  );

  return {
    search,
    setSearch,
    error,
    editingPermission,
    editingDraft,
    setEditingDraft,
    closeEdit,
    startEdit,
    savePermission,
    deletePermission,
    filtered,
  };
}

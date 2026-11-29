import { usePermissionManagement } from '@/features/adminAccess/hooks/usePermissionManagement';
import React from 'react';
import { Modal } from '../../../shared/components/DialogPanels';
import { SearchBar } from '../../../shared/components/SearchBar';
import { Button } from '../../../shared/ui/button';
import { Input } from '../../../shared/ui/input';
import type { AccessControlDto } from '../types';

export const PermissionManagementPanel: React.FC<{
  access: AccessControlDto;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  refreshAccess: () => Promise<void>;
  showToast: (message: string) => void;
}> = ({ access, busy, onBusyChange, refreshAccess, showToast }) => {
  const {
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
  } = usePermissionManagement({ access, busy, onBusyChange, refreshAccess, showToast });
  return (
    <div className="border border-[#E8E9E3] bg-white p-5">
      <h2 className="font-serif text-xl">Danh mục quyền</h2>

      {error && (
        <div className="mt-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      <p className="mt-3 text-sm">
        Quyền gắn với các thao tác được hệ thống hỗ trợ. Tạo vai trò và chọn quyền ở bảng vai trò;
        không tạo mã quyền tùy ý.
      </p>

      <SearchBar label="Tìm quyền" value={search} onChange={setSearch} count={filtered.length} />
      {filtered.length === 0 && (
        <p role="status" className="admin-state">
          Không có quyền khớp tìm kiếm.
        </p>
      )}
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((permission) => (
          <div key={permission.permission_id} className="border border-[#E8E9E3] p-3">
            <p className="font-mono text-xs font-bold">{permission.code}</p>
            <p className="mt-1 text-xs text-[#687069]">{permission.name}</p>
            <div className="mt-3 flex gap-3">
              <Button
                variant="secondary"
                type="button"
                disabled={busy}
                onClick={() => startEdit(permission)}
              >
                Sửa
              </Button>
              <Button
                variant="destructive"
                type="button"
                disabled={busy}
                onClick={() => void deletePermission(permission)}
              >
                Xóa
              </Button>
            </div>
          </div>
        ))}
      </div>

      {editingPermission && (
        <Modal title="Chỉnh sửa quyền" onClose={closeEdit} busy={busy}>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <fieldset disabled={busy} className="mt-4 space-y-3">
            <Input
              className="w-full"
              variant="compact"
              aria-label="Mã quyền"
              value={editingDraft.code}
              readOnly
              maxLength={120}
            />
            <Input
              className="w-full"
              variant="compact"
              aria-label="Tên quyền"
              value={editingDraft.name}
              onChange={(event) =>
                setEditingDraft((current) => ({ ...current, name: event.target.value }))
              }
              maxLength={200}
            />
            <Button
              variant="default"
              type="button"
              disabled={busy}
              onClick={() => void savePermission()}
            >
              Lưu
            </Button>
          </fieldset>
        </Modal>
      )}
    </div>
  );
};

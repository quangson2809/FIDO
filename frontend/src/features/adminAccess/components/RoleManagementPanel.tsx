import { useRoleManagement } from '@/features/adminAccess/hooks/useRoleManagement';
import React from 'react';
import { Modal } from '../../../shared/components/DialogPanels';
import { SearchBar } from '../../../shared/components/SearchBar';
import { Button } from '../../../shared/ui/button';
import { Checkbox } from '../../../shared/ui/checkbox';
import { Input } from '../../../shared/ui/input';
import { Label } from '../../../shared/ui/label';
import { Textarea } from '../../../shared/ui/textarea';
import { togglePermission } from '../model/roleForm';
import type { AccessControlDto } from '../types';
import { AccessChangePreview } from './AccessChangePreview';

export const RoleManagementPanel: React.FC<{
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
  } = useRoleManagement({ access, busy, onBusyChange, refreshAccess, showToast });
  return (
    <div className="space-y-4">
      {error && (
        <div className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      <form onSubmit={createRole} className="space-y-4 border border-[#E8E9E3] bg-white p-5">
        <fieldset disabled={busy} className="contents">
          <div>
            <h2 className="font-serif text-xl">Tạo vai trò</h2>
            <p className="mt-1 text-xs text-[#687069]">Mã vai trò không thể đổi sau khi tạo.</p>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <Input
              variant="compact"
              aria-label="Mã vai trò"
              value={roleDraft.code}
              onChange={(event) =>
                setRoleDraft((current) => ({ ...current, code: event.target.value }))
              }
              placeholder="Mã vai trò"
              maxLength={80}
            />
            <Input
              variant="compact"
              aria-label="Tên vai trò"
              value={roleDraft.name}
              onChange={(event) =>
                setRoleDraft((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Tên vai trò"
              maxLength={150}
            />
            <Input
              variant="compact"
              aria-label="Mô tả"
              value={roleDraft.description}
              onChange={(event) =>
                setRoleDraft((current) => ({ ...current, description: event.target.value }))
              }
              placeholder="Mô tả"
              maxLength={500}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {access.permissions.map((permission) => (
              <Label
                key={permission.permission_id}
                className="flex items-center gap-2 border border-[#D9DDD6] px-2 py-1 text-xs"
              >
                <Checkbox
                  checked={roleDraft.permissionIds.includes(permission.permission_id)}
                  onChange={() =>
                    setRoleDraft((current) => togglePermission(current, permission.permission_id))
                  }
                />
                {permission.code}
              </Label>
            ))}
          </div>

          <Button variant="default" type="submit" disabled={busy}>
            Tạo vai trò
          </Button>
        </fieldset>
      </form>

      <SearchBar label="Tìm vai trò" value={search} onChange={setSearch} count={filtered.length} />
      {filtered.length === 0 && (
        <p role="status" className="admin-state">
          Không có vai trò khớp tìm kiếm.
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {filtered.map((role) => (
          <article key={role.role_id} className="border border-[#E8E9E3] bg-white p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#687069]">#{role.role_id}</p>
                <h2 className="font-serif text-xl">{role.code}</h2>
                <p className="mt-1 text-sm text-[#606863]">{role.name}</p>
                {role.description && (
                  <p className="mt-2 text-xs leading-5 text-[#687069]">{role.description}</p>
                )}
              </div>
              <span className="rounded bg-[#0B2419] px-2 py-1 text-xs font-bold text-white">
                {role.permissions.length} quyền
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {role.permissions.map((permission) => (
                <span
                  key={permission.permission_id}
                  title={permission.name}
                  className="border border-[#D9DDD6] bg-[#F8FAF4] px-2 py-1 text-xs"
                >
                  {permission.code}
                </span>
              ))}
            </div>

            <div className="mt-4 flex gap-3">
              <Button
                variant="secondary"
                type="button"
                disabled={busy}
                onClick={() => startEdit(role)}
              >
                Chỉnh sửa
              </Button>
              <Button
                variant="destructive"
                type="button"
                disabled={busy}
                onClick={() => void deleteRole(role)}
              >
                Xóa
              </Button>
            </div>
          </article>
        ))}
      </div>

      {editingRole && (
        <Modal title="Chỉnh sửa vai trò" onClose={closeEdit} busy={busy}>
          <p className="font-mono text-xs text-[#687069]">{editingRole.code}</p>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <fieldset disabled={busy} className="mt-4 space-y-3">
            <Input
              className="w-full"
              variant="compact"
              aria-label="Tên"
              value={editingRoleDraft.name}
              onChange={(event) =>
                setEditingRoleDraft((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Tên"
              maxLength={150}
            />
            <Textarea
              className="w-full"
              variant="compact"
              aria-label="Mô tả"
              rows={3}
              value={editingRoleDraft.description}
              onChange={(event) =>
                setEditingRoleDraft((current) => ({ ...current, description: event.target.value }))
              }
              placeholder="Mô tả"
              maxLength={500}
            />
            <div className="flex flex-wrap gap-2">
              {access.permissions.map((permission) => (
                <Label
                  key={permission.permission_id}
                  className="flex items-center gap-2 border border-[#D9DDD6] px-2 py-1 text-xs"
                >
                  <Checkbox
                    checked={editingRoleDraft.permissionIds.includes(permission.permission_id)}
                    onChange={() =>
                      setEditingRoleDraft((current) =>
                        togglePermission(current, permission.permission_id),
                      )
                    }
                  />
                  {permission.code}
                </Label>
              ))}
            </div>
            <AccessChangePreview
              label="quyền"
              before={editingRole.permissions.map((permission) => permission.permission_id)}
              after={editingRoleDraft.permissionIds}
              items={access.permissions.map((permission) => ({
                id: permission.permission_id,
                name: permission.code,
              }))}
            />
            <Button variant="default" type="button" disabled={busy} onClick={() => void saveRole()}>
              Lưu
            </Button>
          </fieldset>
        </Modal>
      )}
    </div>
  );
};

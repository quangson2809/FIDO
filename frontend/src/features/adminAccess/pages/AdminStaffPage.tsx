import { useStaff } from '@/features/adminAccess/hooks/useStaff';
import React from 'react';
import { AccessChangePreview } from '../components/AccessChangePreview';
import { Modal } from '../../../shared/components/DialogPanels';
import { PaginationControls } from '../../../shared/components/PaginationControls';
import { QueryFeedback } from '../../../shared/components/QueryFeedback';
import { Button } from '../../../shared/ui/button';
import { Checkbox } from '../../../shared/ui/checkbox';
import { Input } from '../../../shared/ui/input';
import { Label } from '../../../shared/ui/label';
import { NativeSelect } from '../../../shared/ui/native-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../shared/ui/table';

export const AdminStaffPage: React.FC<{ showToast: (msg: string) => void }> = ({ showToast }) => {
  const {
    access,
    detail,
    queryDraft,
    setQueryDraft,
    setQuery,
    roleId,
    setRoleId,
    busy,
    error,
    showCreate,
    setShowCreate,
    createDraft,
    setCreateDraft,
    editPhone,
    setEditPhone,
    editEmail,
    setEditEmail,
    editRoleIds,
    setEditRoleIds,
    setPage,
    list,
    staff,
    loading,
    canDiscard,
    closeDetail,
    toggleRole,
    openDetail,
    createStaff,
    updateStaff,
  } = useStaff(showToast);
  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1B5038]">
            Tài khoản nội bộ
          </p>
          <h1 className="mt-1 font-serif text-3xl">Nhân viên</h1>
          <p className="mt-2 max-w-3xl text-sm text-[#606863]">
            Quản lý tài khoản nội bộ và xem xét vai trò trước khi lưu thay đổi.
          </p>
        </div>
        <Button
          variant="default"
          type="button"
          onClick={() => {
            if (!busy && (!showCreate || canDiscard())) setShowCreate((value) => !value);
          }}
        >
          {showCreate ? 'Đóng' : 'Thêm nhân viên'}
        </Button>
      </header>

      {showCreate && (
        <form onSubmit={createStaff} className="space-y-4 border border-[#E8E9E3] bg-white p-5">
          <fieldset disabled={busy} className="contents">
            <div className="grid gap-3 md:grid-cols-3">
              <Input
                variant="compact"
                aria-label="Họ tên *"
                required
                maxLength={150}
                value={createDraft.fullName}
                placeholder="Họ tên *"
                onChange={(event) =>
                  setCreateDraft((current) => ({ ...current, fullName: event.target.value }))
                }
              />
              <Input
                variant="compact"
                aria-label="Số điện thoại *"
                value={createDraft.phone}
                onChange={(event) =>
                  setCreateDraft((current) => ({ ...current, phone: event.target.value }))
                }
                placeholder="Số điện thoại *"
                maxLength={20}
              />
              <Input
                variant="compact"
                aria-label="Email"
                value={createDraft.email}
                onChange={(event) =>
                  setCreateDraft((current) => ({ ...current, email: event.target.value }))
                }
                placeholder="Email"
                type="email"
                maxLength={254}
              />
              <Input
                variant="compact"
                aria-label="Mật khẩu *"
                value={createDraft.password}
                onChange={(event) =>
                  setCreateDraft((current) => ({ ...current, password: event.target.value }))
                }
                placeholder="Mật khẩu *"
                type="password"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {access?.roles.map((role) => (
                <Label
                  key={role.role_id}
                  className="flex items-center gap-2 border border-[#D9DDD6] px-2 py-1 text-xs"
                >
                  <Checkbox
                    checked={createDraft.roleIds.includes(role.role_id)}
                    onChange={() =>
                      setCreateDraft((current) => ({
                        ...current,
                        roleIds: toggleRole(current.roleIds, role.role_id),
                      }))
                    }
                  />
                  {role.code}
                </Label>
              ))}
            </div>
            <Button variant="default" disabled={busy}>
              Tạo tài khoản
            </Button>
          </fieldset>
        </form>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          list.reload();
          setQuery(queryDraft.trim());
        }}
        className="flex flex-wrap gap-3"
      >
        <Input
          variant="compact"
          aria-label="Số điện thoại hoặc email"
          value={queryDraft}
          onChange={(event) => setQueryDraft(event.target.value)}
          placeholder="Số điện thoại hoặc email"
          className="min-w-64 flex-1 bg-white"
        />
        <NativeSelect
          variant="compact"
          aria-label="Lọc vai trò"
          value={roleId ?? ''}
          onChange={(event) => {
            setPage(1);
            list.reload();
            setRoleId(event.target.value ? Number(event.target.value) : undefined);
          }}
          className="bg-white"
        >
          <option value="">Tất cả vai trò</option>
          {access?.roles.map((role) => (
            <option key={role.role_id} value={role.role_id}>
              {role.code}
            </option>
          ))}
        </NativeSelect>
        <Button variant="default" type="submit">
          Tìm
        </Button>
      </form>
      <QueryFeedback error={list.error} onRetry={list.reload} />
      {error && (
        <div role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <div className="overflow-x-auto border border-[#E8E9E3] bg-white">
        <Table className="w-full text-left text-sm">
          <TableHeader className="bg-[#F5F6F2] text-xs uppercase text-[#687069]">
            <TableRow>
              <TableHead className="px-4 py-3">Tài khoản</TableHead>
              <TableHead className="px-4 py-3">Điện thoại</TableHead>
              <TableHead className="px-4 py-3">Email</TableHead>
              <TableHead className="px-4 py-3">Vai trò</TableHead>
              <TableHead className="px-4 py-3" />
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-[#E8E9E3]">
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="px-4 py-8 text-center">
                  Đang tải...
                </TableCell>
              </TableRow>
            ) : list.error ? null : staff.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="px-4 py-8 text-center text-[#687069]">
                  Không có tài khoản phù hợp.
                </TableCell>
              </TableRow>
            ) : (
              staff.map((member) => (
                <TableRow key={member.account.account_id}>
                  <TableCell className="px-4 py-3 font-mono">
                    #{member.account.account_id}
                  </TableCell>
                  <TableCell className="px-4 py-3 font-semibold">{member.account.phone}</TableCell>
                  <TableCell className="px-4 py-3">{member.account.email ?? '—'}</TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {member.roles.map((role) => (
                        <span
                          key={role.role_id}
                          className="bg-[#0B2419]/10 px-2 py-1 text-xs font-bold"
                        >
                          {role.code}
                        </span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <Button
                      variant="secondary"
                      type="button"
                      disabled={busy}
                      onClick={() => void openDetail(member.account.account_id)}
                    >
                      Chi tiết
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <PaginationControls meta={list.data?.meta} loading={loading} onPage={setPage} />
      {detail && (
        <Modal title="Tài khoản nhân viên" onClose={closeDetail} busy={busy}>
          <fieldset disabled={busy}>
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <p className="text-xs uppercase text-[#687069]">
              Tài khoản #{detail.account.account_id}
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Label className="space-y-1">
                <span className="text-xs font-semibold">Số điện thoại</span>
                <Input
                  className="w-full"
                  variant="compact"
                  value={editPhone}
                  onChange={(event) => setEditPhone(event.target.value)}
                  maxLength={20}
                />
              </Label>
              <Label className="space-y-1">
                <span className="text-xs font-semibold">Email</span>
                <Input
                  className="w-full"
                  variant="compact"
                  value={editEmail}
                  onChange={(event) => setEditEmail(event.target.value)}
                  type="email"
                  maxLength={254}
                />
              </Label>
            </div>
            <h3 className="mt-5 font-bold">Vai trò</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {access?.roles.map((role) => (
                <Label
                  key={role.role_id}
                  className="flex items-center gap-2 border border-[#D9DDD6] px-2 py-1 text-xs"
                >
                  <Checkbox
                    checked={editRoleIds.includes(role.role_id)}
                    onChange={() => setEditRoleIds((current) => toggleRole(current, role.role_id))}
                  />
                  {role.code}
                </Label>
              ))}
            </div>
            <AccessChangePreview
              label="vai trò"
              before={detail.roles.map((role) => role.role_id)}
              after={editRoleIds}
              items={access?.roles.map((role) => ({ id: role.role_id, name: role.name })) ?? []}
            />
            <h3 className="mt-5 font-bold">Quyền hiệu lực đã lưu</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {detail.permissions.map((permission) => (
                <span key={permission.permission_id} className="bg-[#F5F6F2] px-2 py-1 text-xs">
                  {permission.code}
                </span>
              ))}
            </div>
            <Button
              variant="default"
              type="button"
              disabled={busy}
              onClick={() => void updateStaff()}
              className="mt-5"
            >
              Lưu thay đổi
            </Button>
          </fieldset>
        </Modal>
      )}
    </section>
  );
};

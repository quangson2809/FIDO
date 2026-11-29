import { accessControlApi } from '@/features/adminAccess/api/accessControlApi';
import { staffAdminApi } from '@/features/adminAccess/api/staffAdminApi';
import type { AccessControlDto, StaffAccountDetailDto } from '@/features/adminAccess/types';
import { getApiErrorMessage } from '@/services/http/apiError';
import { useDirtyForm } from '@/shared/admin/dirtyFormContext';
import { useRemoteQuery } from '@/shared/hooks/useRemoteQuery';
import React, { useCallback, useEffect, useState } from 'react';

interface StaffDraft {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  roleIds: number[];
}

const emptyDraft: StaffDraft = { fullName: '', phone: '', email: '', password: '', roleIds: [] };

export function useStaff(showToast: (message: string) => void) {
  const [access, setAccess] = useState<AccessControlDto | null>(null);
  const [detail, setDetail] = useState<StaffAccountDetailDto | null>(null);
  const [queryDraft, setQueryDraft] = useState('');
  const [query, setQuery] = useState('');
  const [roleId, setRoleId] = useState<number | undefined>();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createDraft, setCreateDraft] = useState<StaffDraft>(emptyDraft);
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRoleIds, setEditRoleIds] = useState<number[]>([]);

  const [page, setPage] = useState(1);
  const list = useRemoteQuery(
    useCallback(
      () =>
        staffAdminApi.getStaff({
          q: query || undefined,
          role_id: roleId,
          page,
          page_size: 20,
        }),
      [query, roleId, page],
    ),
  );
  const staff = list.data?.data ?? [];
  const loading = list.loading;
  const editDirty = Boolean(
    detail &&
    (editPhone !== detail.account.phone ||
      editEmail !== (detail.account.email ?? '') ||
      JSON.stringify([...editRoleIds].sort()) !==
        JSON.stringify(detail.roles.map((role) => role.role_id).sort())),
  );
  const canDiscard = useDirtyForm(
    editDirty || JSON.stringify(createDraft) !== JSON.stringify(emptyDraft),
  );
  const closeDetail = () => {
    if (!busy && canDiscard()) setDetail(null);
  };

  useEffect(() => {
    let active = true;
    void accessControlApi
      .getAccessControl()
      .then((result) => {
        if (active) setAccess(result);
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError, 'Không thể tải danh sách vai trò.'));
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleRole = (roleIds: number[], nextRoleId: number): number[] =>
    roleIds.includes(nextRoleId)
      ? roleIds.filter((id) => id !== nextRoleId)
      : [...roleIds, nextRoleId];

  const applyStaffDetail = (result: StaffAccountDetailDto) => {
    setDetail(result);
    setEditPhone(result.account.phone);
    setEditEmail(result.account.email ?? '');
    setEditRoleIds(result.roles.map((role) => role.role_id));
  };
  const openDetail = async (accountId: number) => {
    if (busy || !canDiscard()) return;
    setBusy(true);
    try {
      const result = await staffAdminApi.getStaffDetail(accountId);
      applyStaffDetail(result);
    } catch (requestError: unknown) {
      showToast(getApiErrorMessage(requestError, 'Không thể tải chi tiết nhân viên.'));
    } finally {
      setBusy(false);
    }
  };

  const createStaff = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !createDraft.fullName.trim() || !createDraft.phone.trim() || !createDraft.password)
      return;
    setBusy(true);
    try {
      const created = await staffAdminApi.createStaff({
        full_name: createDraft.fullName.trim(),
        phone: createDraft.phone.trim(),
        email: createDraft.email.trim() || null,
        password: createDraft.password,
        role_ids: createDraft.roleIds,
      });
      setCreateDraft(emptyDraft);
      setShowCreate(false);
      list.reload();
      applyStaffDetail(created);
      showToast('Đã tạo tài khoản nhân viên.');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể tạo tài khoản nhân viên.'));
    } finally {
      setBusy(false);
    }
  };

  const updateStaff = async () => {
    if (!detail || busy || !editPhone.trim()) return;
    if (
      !window.confirm(
        `Lưu tài khoản ${detail.account.phone}?\nVai trò hiện tại: ${detail.roles.map((role) => role.code).join(', ')}\nVai trò sau khi lưu: ${
          access?.roles
            .filter((role) => editRoleIds.includes(role.role_id))
            .map((role) => role.code)
            .join(', ') || 'Không có'
        }`,
      )
    )
      return;
    setBusy(true);
    try {
      const updated = await staffAdminApi.updateStaff(detail.account.account_id, {
        phone: editPhone.trim(),
        email: editEmail.trim(),
        role_ids: editRoleIds,
      });
      setDetail(updated);
      setEditPhone(updated.account.phone);
      setEditEmail(updated.account.email ?? '');
      setEditRoleIds(updated.roles.map((role) => role.role_id));
      list.reload();
      showToast('Đã cập nhật tài khoản nhân viên.');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể cập nhật tài khoản nhân viên.'));
    } finally {
      setBusy(false);
    }
  };

  return {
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
  };
}

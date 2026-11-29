import { supplierApi } from '@/features/inventory/api/supplierApi';
import type { SupplierCreateInput, SupplierDto, SupplierStatus } from '@/features/inventory/types';
import { getApiErrorMessage } from '@/services/http/apiError';
import { useDirtyForm } from '@/shared/admin/dirtyFormContext';
import { useRemoteQuery } from '@/shared/hooks/useRemoteQuery';
import React, { useCallback, useState } from 'react';

const blankForm: SupplierCreateInput = { name: '', phone: null, email: null, status: 'ACTIVE' };

export function useSuppliers({
  showToast,
  canWrite,
}: {
  showToast: (message: string) => void;
  canWrite: boolean;
}) {
  const [queryInput, setQueryInput] = useState('');
  const [queryText, setQueryText] = useState('');
  const [status, setStatus] = useState<SupplierStatus | ''>('');
  const [page, setPage] = useState(1);
  const list = useRemoteQuery(
    useCallback(
      () =>
        supplierApi.listSuppliers({
          ...(queryText ? { q: queryText } : {}),
          ...(status ? { status } : {}),
          page,
          page_size: 20,
        }),
      [page, queryText, status],
    ),
  );
  const rows = list.data?.data ?? [];
  const meta = list.data?.meta ?? null;
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<SupplierCreateInput>(blankForm);
  const [detail, setDetail] = useState<SupplierDto | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedForm, setSavedForm] = useState<SupplierCreateInput>(blankForm);
  const canDiscard = useDirtyForm(JSON.stringify(form) !== JSON.stringify(savedForm));

  const setField = <K extends keyof SupplierCreateInput>(key: K, value: SupplierCreateInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const startEdit = (supplier: SupplierDto) => {
    if (!canWrite || saving || !canDiscard()) return;
    const nextForm: SupplierCreateInput = {
      name: supplier.name,
      phone: supplier.phone,
      email: supplier.email,
      status: supplier.status,
    };
    setEditingId(supplier.supplier_id);
    setForm(nextForm);
    setSavedForm(nextForm);
  };
  const resetForm = () => {
    setEditingId(null);
    setForm(blankForm);
    setSavedForm(blankForm);
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canWrite || !form.name.trim() || saving) return;
    const normalized: SupplierCreateInput = {
      name: form.name.trim(),
      phone: form.phone?.trim() || null,
      email: form.email?.trim() || null,
      status: form.status,
    };
    setSaving(true);
    setError(null);
    try {
      const updated =
        editingId === null
          ? await supplierApi.createSupplier(normalized)
          : await supplierApi.updateSupplier(editingId, normalized);
      setDetail((current) => (current?.supplier_id === updated.supplier_id ? updated : current));
      list.reload();
      resetForm();
      showToast(editingId === null ? 'Đã tạo nhà cung cấp.' : 'Đã cập nhật nhà cung cấp.');
    } catch (requestError: unknown) {
      setError(
        getApiErrorMessage(
          requestError,
          'Không thể lưu nhà cung cấp. Kiểm tra dữ liệu và quyền INVENTORY_WRITE.',
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  return {
    queryInput,
    setQueryInput,
    queryText,
    setQueryText,
    status,
    setStatus,
    setPage,
    list,
    rows,
    meta,
    error,
    form,
    detail,
    setDetail,
    editingId,
    saving,
    canDiscard,
    setField,
    startEdit,
    resetForm,
    save,
  };
}

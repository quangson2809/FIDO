import { inventoryApi } from '@/features/inventory/api/inventoryApi';
import type {
  InventoryAdjustmentReasonCode,
  InventoryRowDto,
  InventoryTransactionType,
} from '@/features/inventory/types';
import { getApiErrorMessage } from '@/services/http/apiError';
import { useDirtyForm } from '@/shared/admin/dirtyFormContext';
import { useRemoteQuery } from '@/shared/hooks/useRemoteQuery';
import React, { useCallback, useState } from 'react';
import { useLocation } from 'react-router-dom';

const createSourceOperationId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
    return crypto.randomUUID();
  return 'adjust:' + Date.now() + ':' + Math.random().toString(36).slice(2, 14);
};

export function useInventory({
  showToast,
  canWrite,
}: {
  showToast: (message: string) => void;
  canWrite: boolean;
}) {
  const historyMode = useLocation().pathname.endsWith('/history');
  const [skuInput, setSkuInput] = useState('');
  const [sku, setSku] = useState('');
  const [page, setPage] = useState(1);
  const list = useRemoteQuery(
    useCallback(
      () => inventoryApi.listInventory({ ...(sku ? { sku } : {}), page, page_size: 20 }),
      [page, sku],
    ),
  );
  const rows = list.data?.data ?? [];
  const meta = list.data?.meta ?? null;
  const loading = list.loading;
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<InventoryRowDto | null>(null);
  const [delta, setDelta] = useState('');
  const [reasonCode, setReasonCode] = useState<InventoryAdjustmentReasonCode>('COUNT_CORRECTION');
  const [sourceOperationId, setSourceOperationId] = useState(createSourceOperationId);
  const [saving, setSaving] = useState(false);
  const [transactionType, setTransactionType] = useState<InventoryTransactionType | ''>('');
  const [transactionPage, setTransactionPage] = useState(1);

  const canDiscard = useDirtyForm(
    Boolean(selected && (delta || reasonCode !== 'COUNT_CORRECTION')),
  );

  const history = useRemoteQuery(
    useCallback(
      () =>
        inventoryApi.listTransactions({
          transaction_type: transactionType || undefined,
          page: transactionPage,
          page_size: 20,
        }),
      [transactionPage, transactionType],
    ),
  );
  const transactions = history.data?.data ?? [];
  const transactionMeta = history.data?.meta;

  const applySearch = (event: React.FormEvent) => {
    event.preventDefault();
    list.reload();
    setPage(1);
    setSku(skuInput.trim());
  };

  const changePage = (nextPage: number) => {
    list.reload();
    setPage(nextPage);
  };

  const adjust = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canWrite || !selected || saving) return;
    const parsedDelta = Number(delta);
    if (
      (['DAMAGE', 'LOSS'].includes(reasonCode) && parsedDelta > 0) ||
      (reasonCode === 'FOUND' && parsedDelta < 0)
    ) {
      setError('Hư hỏng và thất thoát phải giảm kho; tìm thấy hàng phải tăng kho.');
      return;
    }
    if (
      !Number.isSafeInteger(parsedDelta) ||
      parsedDelta === 0 ||
      selected.available_quantity + parsedDelta < 0 ||
      !Number.isSafeInteger(selected.version) ||
      selected.version < 0 ||
      !sourceOperationId
    ) {
      setError(
        'Nhập số nguyên khác 0, số lượng sau điều chỉnh không âm và kiểm tra lại phiên bản tồn kho.',
      );
      return;
    }
    if (
      !window.confirm(
        `Điều chỉnh ${selected.product_name ?? selected.sku} · Sản phẩm #${selected.product_id} tại kho #${selected.warehouse_id} (phiên bản ${selected.version}) từ ${selected.available_quantity} thành ${selected.available_quantity + parsedDelta}?\nMã lý do: ${reasonCode}. Tồn kho sẽ được kiểm tra lại khi lưu.`,
      )
    )
      return;
    setSaving(true);
    setError(null);
    try {
      await inventoryApi.adjustInventory({
        product_id: selected.product_id,
        quantity_delta: parsedDelta,
        reason_code: reasonCode,
        source_operation_id: sourceOperationId,
        expected_version: selected.version,
      });
      list.reload();
      setSelected(null);
      setDelta('');
      setReasonCode('COUNT_CORRECTION');
      setSourceOperationId(createSourceOperationId());
      setTransactionPage(1);
      history.reload();
      showToast('Đã điều chỉnh tồn kho.');
    } catch (requestError: unknown) {
      setError(
        getApiErrorMessage(
          requestError,
          'Không thể điều chỉnh tồn kho. Kiểm tra quyền, mã sản phẩm, mã lý do, phiên bản kho và số lượng khả dụng.',
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const openAdjustment = (row: InventoryRowDto) => {
    if (saving || !canDiscard()) return;
    setSelected(row);
    setDelta('');
    setReasonCode('COUNT_CORRECTION');
    setSourceOperationId(createSourceOperationId());
  };

  return {
    historyMode,
    skuInput,
    setSkuInput,
    list,
    rows,
    meta,
    loading,
    error,
    selected,
    delta,
    setDelta,
    reasonCode,
    setReasonCode,
    saving,
    transactionType,
    setTransactionType,
    setTransactionPage,
    openAdjustment,
    history,
    transactions,
    transactionMeta,
    applySearch,
    changePage,
    adjust,
  };
}

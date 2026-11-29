import { goodsReceiptApi } from '@/features/inventory/api/goodsReceiptApi';
import { useActiveSuppliers } from '@/features/inventory/api/useActiveSuppliers';
import { emptyReceiptItem as emptyItem } from '@/features/inventory/model/goodsReceiptForm';
import type {
  GoodsReceiptDetailDto,
  GoodsReceiptItemInput,
  GoodsReceiptStatus,
} from '@/features/inventory/types';
import { getApiErrorMessage } from '@/services/http/apiError';
import { useDirtyForm } from '@/shared/admin/dirtyFormContext';
import { useRemoteQuery } from '@/shared/hooks/useRemoteQuery';
import React, { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useGoodsReceipts({
  showToast,
  canWrite,
}: {
  showToast: (message: string) => void;
  canWrite: boolean;
}) {
  const [params, setParams] = useSearchParams();
  const statuses = ['DRAFT', 'CONFIRMED', 'CANCELLED'] as const;
  const statusParam = params.get('status');
  const status: GoodsReceiptStatus | '' =
    statusParam === 'DRAFT' || statusParam === 'CONFIRMED' || statusParam === 'CANCELLED'
      ? statusParam
      : '';
  const setStatus = (value: string) => setParams(value ? { status: value } : {});
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<GoodsReceiptDetailDto | null>(null);
  const [supplierId, setSupplierId] = useState('');
  const [items, setItems] = useState<GoodsReceiptItemInput[]>([emptyItem()]);
  const [saving, setSaving] = useState(false);
  const [pickingRow, setPickingRow] = useState<number | null>(null);

  const draftKey = JSON.stringify({ supplierId, items });
  const [savedDraft, setSavedDraft] = useState(draftKey);
  const dirty = draftKey !== savedDraft;
  const canDiscard = useDirtyForm(dirty);
  const loadReceipts = useCallback(
    () =>
      goodsReceiptApi.listReceipts({
        receipt_status: status || undefined,
        page,
        page_size: 20,
      }),
    [page, status],
  );
  const list = useRemoteQuery(loadReceipts);
  const supplierQuery = useActiveSuppliers();
  const receipts = list.data?.data ?? [];
  const meta = list.data?.meta;
  const suppliers = supplierQuery.data?.data ?? [];
  const isDraft = selected?.receipt_status === 'DRAFT';

  const resetDraftForm = () => {
    setSelected(null);
    setSupplierId('');
    setItems([emptyItem()]);
    setSavedDraft(JSON.stringify({ supplierId: '', items: [emptyItem()] }));
    setError(null);
  };
  const editDetail = (detail: GoodsReceiptDetailDto) => {
    const nextItems = detail.items.map((item) => ({
      product_id: item.product_id,
      quantity_received: item.quantity_received,
      unit_cost: item.unit_cost,
    }));
    const nextSupplierId = String(detail.supplier_id);
    setSelected(detail);
    setSupplierId(nextSupplierId);
    setItems(nextItems);
    setSavedDraft(JSON.stringify({ supplierId: nextSupplierId, items: nextItems }));
  };
  const openDetail = async (receiptId: number) => {
    if (saving || !canDiscard()) return;
    setSaving(true);
    setError(null);
    try {
      editDetail(await goodsReceiptApi.getReceipt(receiptId));
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể tải chi tiết phiếu nhập.'));
    } finally {
      setSaving(false);
    }
  };
  const setItem = (index: number, patch: Partial<GoodsReceiptItemInput>) =>
    setItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    );

  const normalizedItems = (): GoodsReceiptItemInput[] | null => {
    if (items.length === 0) return null;
    const normalized = items.map((item) => ({
      product_id: Number(item.product_id),
      quantity_received: Number(item.quantity_received),
      unit_cost: Number(item.unit_cost),
    }));
    if (
      normalized.some(
        (item) =>
          !Number.isSafeInteger(item.product_id) ||
          item.product_id <= 0 ||
          !Number.isSafeInteger(item.quantity_received) ||
          item.quantity_received <= 0 ||
          !Number.isSafeInteger(item.unit_cost) ||
          item.unit_cost < 0,
      )
    )
      return null;
    if (new Set(normalized.map((item) => item.product_id)).size !== normalized.length) return null;
    return normalized;
  };

  const saveReceipt = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canWrite || saving) return;
    const parsedSupplier = Number(supplierId);
    const normalized = normalizedItems();
    if (!Number.isSafeInteger(parsedSupplier) || parsedSupplier <= 0 || !normalized) {
      setError(
        'Chọn nhà cung cấp ACTIVE và SKU cho mỗi dòng, nhập số lượng nhận và giá vốn hợp lệ; không được trùng SKU.',
      );
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const detail = selected
        ? await goodsReceiptApi.updateReceipt(selected.receipt_id, {
            supplier_id: parsedSupplier,
            items: normalized,
          })
        : await goodsReceiptApi.createReceipt({ supplier_id: parsedSupplier, items: normalized });
      editDetail(detail);
      list.reload();
      showToast(selected ? 'Đã cập nhật bản nháp phiếu nhập.' : 'Đã tạo bản nháp phiếu nhập.');
    } catch (requestError: unknown) {
      setError(
        getApiErrorMessage(
          requestError,
          'Không thể lưu phiếu nhập. Kiểm tra trạng thái DRAFT, nhà cung cấp và SKU đã chọn.',
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (action: 'CONFIRM' | 'CANCEL') => {
    if (!canWrite || !selected || saving) return;
    if (dirty) {
      setError('Phiếu có thay đổi chưa lưu. Hãy lưu bản nháp trước khi xác nhận hoặc hủy.');
      return;
    }
    const message =
      action === 'CONFIRM'
        ? 'Xác nhận phiếu ' +
          selected.receipt_code +
          '? ' +
          selected.items.length +
          ' dòng với tổng ' +
          selected.items.reduce((total, item) => total + item.quantity_received, 0) +
          ' sản phẩm sẽ được cộng vào kho.'
        : 'Hủy phiếu ' + selected.receipt_code + '? Phiếu sẽ không cộng tồn kho.';
    if (!window.confirm(message)) return;
    setSaving(true);
    setError(null);
    try {
      const detail = await goodsReceiptApi.receiptAction(selected.receipt_id, action);
      editDetail(detail);
      list.reload();
      showToast(action === 'CONFIRM' ? 'Đã xác nhận nhập kho.' : 'Đã hủy phiếu nhập.');
    } catch (requestError: unknown) {
      setError(
        getApiErrorMessage(
          requestError,
          'Không thể thao tác. Chỉ phiếu DRAFT mới có thể xác nhận hoặc hủy.',
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  return {
    statuses,
    status,
    setStatus,
    setPage,
    error,
    selected,
    supplierId,
    setSupplierId,
    items,
    setItems,
    saving,
    pickingRow,
    setPickingRow,
    dirty,
    canDiscard,
    list,
    supplierQuery,
    receipts,
    meta,
    suppliers,
    isDraft,
    resetDraftForm,
    openDetail,
    setItem,
    saveReceipt,
    runAction,
  };
}

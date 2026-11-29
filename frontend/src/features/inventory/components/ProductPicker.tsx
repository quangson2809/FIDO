import { Label } from '../../../shared/ui/label';
import { Input } from '../../../shared/ui/input';
import { Button } from '../../../shared/ui/button';
import { useCallback, useState } from 'react';
import { inventoryApi } from '../api/inventoryApi';
import type { InventoryRowDto } from '../types';
import { useRemoteQuery } from '../../../shared/hooks/useRemoteQuery';
import { Modal } from '../../../shared/components/DialogPanels';
import { QueryFeedback } from '../../../shared/components/QueryFeedback';
import { PaginationControls } from '../../../shared/components/PaginationControls';

export function ProductPicker({
  excludedIds,
  onSelect,
  onClose,
}: {
  excludedIds: readonly number[];
  onSelect: (product: InventoryRowDto) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState('');
  const [sku, setSku] = useState('');
  const [page, setPage] = useState(1);
  const query = useRemoteQuery(
    useCallback(
      () => inventoryApi.listInventory({ sku: sku || undefined, page, page_size: 20 }),
      [sku, page],
    ),
  );
  const products = (query.data?.data ?? []).filter(
    (row, index, rows) =>
      rows.findIndex((candidate) => candidate.product_id === row.product_id) === index,
  );

  return (
    <Modal title="Chọn sản phẩm theo SKU" onClose={onClose}>
      <form
        className="admin-filter"
        onSubmit={(event) => {
          event.preventDefault();
          setSku(draft.trim());
          setPage(1);
          if (sku === draft.trim() && page === 1) query.reload();
        }}
      >
        <Label>
          SKU cần tìm
          <Input
            variant="plain"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Để trống để duyệt tất cả"
          />
        </Label>
        <Button variant="default" type="submit">
          Tìm SKU
        </Button>
      </form>
      <p className="mb-3 text-xs text-[#606863]">
        Nhập đầy đủ SKU để tìm chính xác, hoặc để trống để duyệt sản phẩm. Có thể chọn sản phẩm chưa
        có tồn kho.
      </p>
      <QueryFeedback
        loading={query.loading}
        error={query.error}
        empty={products.length === 0}
        filtered={Boolean(sku)}
        onRetry={query.reload}
      />
      <div className="space-y-2">
        {products.map((row) => (
          <Button
            variant="ghost"
            type="button"
            key={row.product_id}
            disabled={excludedIds.includes(row.product_id)}
            onClick={() => onSelect(row)}
            className="admin-variant-option"
          >
            <span className="min-w-0 break-words">
              <strong className="break-all">{row.sku}</strong>
              <span className="block">{row.product_name ?? 'Chưa đặt tên'}</span>
            </span>
            <span className="shrink-0">
              {excludedIds.includes(row.product_id) ? 'Đã chọn' : `Tồn: ${row.available_quantity}`}
            </span>
          </Button>
        ))}
      </div>
      <PaginationControls meta={query.data?.meta} loading={query.loading} onPage={setPage} />
    </Modal>
  );
}

export function ReceiptProductLabel({ productId }: { productId: number }) {
  const query = useRemoteQuery(
    useCallback(
      () => inventoryApi.listInventory({ product_id: productId, page_size: 1 }),
      [productId],
    ),
  );
  const row = query.data?.data[0];
  return (
    <div className="min-w-0 break-words text-sm">
      {row && (
        <>
          <strong className="break-all">SKU: {row.sku}</strong>
          <p className="text-xs text-[#606863]">{row.product_name ?? 'Chưa đặt tên'}</p>
        </>
      )}
      {!query.loading && !row && (
        <p>Không tải được SKU của sản phẩm đã lưu. Dòng phiếu vẫn được giữ nguyên.</p>
      )}
      <QueryFeedback loading={query.loading} error={query.error} onRetry={query.reload} />
    </div>
  );
}

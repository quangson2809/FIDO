import { useInventory } from '@/features/inventory/hooks/useInventory';
import React from 'react';
import { Link } from 'react-router-dom';
import { StocktakePanel } from '../../features/inventory/components/StocktakePanel';
import { inventoryStatusLabel } from '../../features/inventory/model/inventoryLabels';
import type {
  InventoryAdjustmentReasonCode,
  InventoryTransactionType,
} from '../../features/inventory/types';
import { PaginationControls } from '../../shared/components/PaginationControls';
import { QueryFeedback } from '../../shared/components/QueryFeedback';
import { formatVietnamDateTime } from '../../shared/time/formatVietnamDateTime';
import { Button } from '../../shared/ui/button';
import { Input } from '../../shared/ui/input';
import { Label } from '../../shared/ui/label';
import { NativeSelect } from '../../shared/ui/native-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../shared/ui/table';

const transactionTypes: InventoryTransactionType[] = [
  'OPENING',
  'GOODS_RECEIPT',
  'ORDER',
  'ORDER_CANCEL_REVERSAL',
  'RETURN_RESTOCK',
  'ADJUSTMENT',
];

export const AdminInventoryView: React.FC<{
  showToast: (msg: string) => void;
  canWrite: boolean;
}> = ({ showToast, canWrite }) => {
  const {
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
  } = useInventory({ showToast, canWrite });
  return (
    <div className="space-y-7">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1B5038]">Tồn kho</p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-[#0B2419]">
          {historyMode ? 'Lịch sử giao dịch kho' : 'Tồn kho theo sản phẩm'}
        </h1>
        <p className="mt-2 text-sm text-[#606863]">
          Kiểm tra số lượng theo mã sản phẩm, kho và SKU. Mỗi điều chỉnh cần có lý do cụ thể.
        </p>
      </header>

      <nav aria-label="Quản lý kho" className="admin-steps">
        <Link to="/admin/inventory" aria-current={!historyMode ? 'page' : undefined}>
          Tồn kho
        </Link>
        <Link to="/admin/inventory/history" aria-current={historyMode ? 'page' : undefined}>
          Lịch sử giao dịch
        </Link>
      </nav>
      <div hidden={historyMode} className="space-y-5">
        <QueryFeedback error={list.error} onRetry={list.reload} />
        {error && (
          <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={applySearch}
          className="flex flex-wrap gap-3 rounded-lg border border-[#E2E5DE] bg-white p-4"
        >
          <Input
            variant="compact"
            aria-label="Lọc theo SKU"
            value={skuInput}
            onChange={(event) => setSkuInput(event.target.value)}
            placeholder="Lọc theo SKU"
            className="min-w-64 flex-1"
          />
          <Button variant="default">Tìm</Button>
        </form>

        <section className="overflow-x-auto rounded-lg border border-[#E2E5DE] bg-white">
          {loading ? (
            <div className="p-10 text-center text-sm text-[#606863]">Đang tải tồn kho...</div>
          ) : list.error ? null : rows.length === 0 ? (
            <div className="p-10 text-center text-sm">Không có dòng tồn kho phù hợp.</div>
          ) : (
            <Table className="min-w-full text-left text-sm">
              <TableHeader className="bg-[#F5F6F2] text-xs uppercase text-[#606863]">
                <TableRow>
                  <TableHead className="px-4 py-3">Sản phẩm / SKU</TableHead>
                  <TableHead className="px-4 py-3">Tên sản phẩm</TableHead>
                  <TableHead className="px-4 py-3">Kho</TableHead>
                  <TableHead className="px-4 py-3 text-right">Khả dụng</TableHead>
                  <TableHead className="px-4 py-3" />
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-[#E2E5DE]">
                {rows.map((row) => (
                  <TableRow key={`${row.warehouse_id}-${row.product_id}`}>
                    <TableCell className="px-4 py-3">
                      <strong className="font-mono">Sản phẩm #{row.product_id}</strong>
                      <p className="text-xs text-[#606863]">{row.sku}</p>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <strong>{row.product_name ?? '—'}</strong>
                    </TableCell>
                    <TableCell className="px-4 py-3">Kho #{row.warehouse_id}</TableCell>
                    <TableCell className="px-4 py-3 text-right text-lg font-bold">
                      {row.available_quantity}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      {canWrite && (
                        <Button
                          variant="secondary"
                          type="button"
                          onClick={() => openAdjustment(row)}
                        >
                          Điều chỉnh
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>

        {meta && meta.total_pages > 1 && (
          <PaginationControls meta={meta} loading={loading} onPage={changePage} />
        )}

        {canWrite && selected && (
          <form onSubmit={adjust} className="rounded-lg border border-[#E2E5DE] bg-white p-5">
            <fieldset disabled={saving} className="contents">
              <h2 className="font-serif text-xl font-bold">
                Điều chỉnh {selected.product_name ?? selected.sku}
              </h2>
              <p className="mt-1 text-xs text-[#606863]">
                Hiện khả dụng: {selected.available_quantity}. Phiên bản tồn kho: {selected.version}.
                Nhập số dương để tăng kho, số âm để giảm kho. Nếu tồn kho đã thay đổi, hãy tải lại
                trước khi lưu.
              </p>
              <p className="mt-3 font-semibold">
                Dự kiến: {selected.available_quantity} →{' '}
                {Number.isInteger(Number(delta))
                  ? selected.available_quantity + Number(delta)
                  : '—'}
              </p>
              <div className="mt-4 grid gap-3 md:grid-cols-[180px_1fr_auto]">
                <Input
                  variant="compact"
                  type="number"
                  step="1"
                  required
                  value={delta}
                  onChange={(event) => setDelta(event.target.value)}
                  aria-label="Số lượng điều chỉnh"
                  placeholder="Tăng (+) / giảm (−)"
                />
                <Label className="block text-sm">
                  <span className="mb-1 block text-xs font-semibold">Mã lý do *</span>
                  <NativeSelect
                    variant="compact"
                    aria-label="Mã lý do điều chỉnh"
                    required
                    value={reasonCode}
                    onChange={(event) =>
                      setReasonCode(event.target.value as InventoryAdjustmentReasonCode)
                    }
                    className="w-full bg-white"
                  >
                    <option value="COUNT_CORRECTION">Kiểm kê chênh lệch</option>
                    <option value="DAMAGE">Hư hỏng</option>
                    <option value="LOSS">Thất thoát</option>
                    <option value="FOUND">Tìm thấy</option>
                    <option value="DATA_CORRECTION">Điều chỉnh dữ liệu</option>
                  </NativeSelect>
                </Label>
                <Button variant="default" disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Xác nhận'}
                </Button>
              </div>
            </fieldset>
          </form>
        )}
      </div>
      <section hidden={!historyMode} className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-bold">Lịch sử giao dịch kho</h2>
            <p className="text-xs text-[#606863]">
              Các lần nhập, xuất và điều chỉnh kho đã được ghi nhận.
            </p>
          </div>
          <NativeSelect
            variant="compact"
            aria-label="Loại giao dịch"
            value={transactionType}
            onChange={(event) => {
              setTransactionPage(1);
              setTransactionType(event.target.value as InventoryTransactionType | '');
            }}
            className="bg-white"
          >
            <option value="">Tất cả loại</option>
            {transactionTypes.map((item) => (
              <option key={item} value={item}>
                {inventoryStatusLabel(item)}
              </option>
            ))}
          </NativeSelect>
        </div>
        <QueryFeedback
          loading={history.loading}
          error={history.error}
          empty={!history.loading && !history.error && transactions.length === 0}
          onRetry={history.reload}
        />
        <div className="overflow-x-auto rounded-lg border border-[#E2E5DE] bg-white">
          <Table className="min-w-full text-left text-sm">
            <TableHeader className="bg-[#F5F6F2] text-xs uppercase text-[#606863]">
              <TableRow>
                <TableHead className="px-4 py-3">Thời gian / Mã</TableHead>
                <TableHead className="px-4 py-3">Sản phẩm / Kho</TableHead>
                <TableHead className="px-4 py-3">Loại</TableHead>
                <TableHead className="px-4 py-3 text-right">Thay đổi</TableHead>
                <TableHead className="px-4 py-3">Nguồn</TableHead>
                <TableHead className="px-4 py-3">Lý do</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-[#E2E5DE]">
              {transactions.map((tx) => (
                <TableRow key={tx.txn_id}>
                  <TableCell className="px-4 py-3 font-mono">
                    #{tx.txn_id}
                    <p className="text-xs">{formatVietnamDateTime(tx.created_at)}</p>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    Sản phẩm #{tx.product_id}
                    <p className="text-xs text-[#606863]">Kho #{tx.warehouse_id}</p>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    {inventoryStatusLabel(tx.transaction_type)}
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right font-bold">
                    {tx.quantity_delta > 0 ? '+' : ''}
                    {tx.quantity_delta}
                  </TableCell>
                  <TableCell className="px-4 py-3 text-xs">
                    {tx.order_item_id
                      ? `Order item #${tx.order_item_id}`
                      : tx.goods_receipt_item_id
                        ? `Receipt item #${tx.goods_receipt_item_id}`
                        : 'Manual'}
                  </TableCell>
                  <TableCell className="max-w-sm px-4 py-3 text-xs">{tx.reason ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {transactionMeta && transactionMeta.total_pages > 1 && (
          <PaginationControls
            meta={transactionMeta}
            loading={history.loading}
            onPage={setTransactionPage}
          />
        )}
      </section>
      {!historyMode && <StocktakePanel rows={rows} canWrite={canWrite} onChanged={list.reload} />}
    </div>
  );
};

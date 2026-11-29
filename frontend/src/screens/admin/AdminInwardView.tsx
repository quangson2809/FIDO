import { useGoodsReceipts } from '@/features/inventory/hooks/useGoodsReceipts';
import React from 'react';
import { ActiveSupplierPicker } from '../../features/inventory/components/ActiveSupplierPicker';
import { InventoryStatusBadge } from '../../features/inventory/components/InventoryStatusBadge';
import { ReceiptCorrectionPanel } from '../../features/inventory/components/ReceiptCorrectionPanel';
import {
  ProductPicker,
  ReceiptProductLabel,
} from '../../features/inventory/components/VariantPicker';
import { emptyReceiptItem as emptyItem } from '../../features/inventory/model/goodsReceiptForm';
import { inventoryStatusLabel } from '../../features/inventory/model/inventoryLabels';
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

export const AdminInwardView: React.FC<{
  showToast: (msg: string) => void;
  onNavigateTab: (tab: string, breadcrumb: string) => void;
  canWrite: boolean;
}> = ({ showToast, onNavigateTab, canWrite }) => {
  const {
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
  } = useGoodsReceipts({ showToast, canWrite });
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1B5038]">
            Phiếu nhập hàng
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold">Phiếu nhập kho</h1>
          <p className="mt-2 text-sm text-[#606863]">
            Chọn sản phẩm theo SKU, nhập số lượng nhận, giá vốn VND và nhà cung cấp để tạo phiếu
            nháp.
          </p>
        </div>
        <div className="flex gap-2">
          {canWrite && (
            <Button
              variant="default"
              type="button"
              disabled={saving}
              onClick={() => {
                if (canDiscard()) resetDraftForm();
              }}
            >
              Phiếu mới
            </Button>
          )}
          <Button
            variant="secondary"
            type="button"
            onClick={() => onNavigateTab('suppliers', 'Nhà cung cấp')}
          >
            Nhà cung cấp
          </Button>
        </div>
      </header>

      <QueryFeedback loading={list.loading} error={list.error} onRetry={list.reload} />
      {!canWrite && !selected && (
        <QueryFeedback
          loading={supplierQuery.loading}
          error={supplierQuery.error}
          onRetry={supplierQuery.reload}
        />
      )}
      {error && (
        <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}{' '}
          <Button
            variant="secondary"
            type="button"
            className="mt-2"
            onClick={() => {
              list.reload();
              supplierQuery.reload();
            }}
          >
            Thử tải lại
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_430px]">
        <section className="min-w-0 space-y-4">
          <NativeSelect
            variant="compact"
            aria-label="Trạng thái phiếu nhập"
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
            className="bg-white"
          >
            <option value="">Tất cả trạng thái</option>
            {statuses.map((item) => (
              <option key={item} value={item}>
                {inventoryStatusLabel(item)}
              </option>
            ))}
          </NativeSelect>
          <div className="overflow-x-auto rounded-lg border border-[#E2E5DE] bg-white">
            {list.loading ? (
              <div className="p-10 text-center text-sm">Đang tải...</div>
            ) : list.error ? null : receipts.length === 0 ? (
              <div className="p-10 text-center text-sm">Chưa có phiếu nhập.</div>
            ) : (
              <Table className="min-w-full text-left text-sm">
                <TableHeader className="bg-[#F5F6F2] text-xs uppercase text-[#606863]">
                  <TableRow>
                    <TableHead className="px-4 py-3">Phiếu</TableHead>
                    <TableHead className="px-4 py-3">Nhà cung cấp</TableHead>
                    <TableHead className="px-4 py-3">Tạo lúc</TableHead>
                    <TableHead className="px-4 py-3">Trạng thái</TableHead>
                    <TableHead className="px-4 py-3" />
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-[#E2E5DE]">
                  {receipts.map((receipt) => (
                    <TableRow key={receipt.receipt_id}>
                      <TableCell className="px-4 py-3">
                        <strong className="font-mono">{receipt.receipt_code}</strong>
                        <p className="text-xs text-[#606863]">#{receipt.receipt_id}</p>
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        {suppliers.find((supplier) => supplier.supplier_id === receipt.supplier_id)
                          ?.name ?? 'Nhà cung cấp #' + receipt.supplier_id}
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        {formatVietnamDateTime(receipt.created_at)}
                      </TableCell>
                      <TableCell className="px-4 py-3 font-bold">
                        <InventoryStatusBadge status={receipt.receipt_status} />
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right">
                        <Button
                          variant="secondary"
                          type="button"
                          disabled={saving}
                          onClick={() => void openDetail(receipt.receipt_id)}
                        >
                          Chi tiết
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
          <PaginationControls meta={meta} loading={list.loading} onPage={setPage} />
        </section>

        <aside className="min-w-0 rounded-lg border border-[#E2E5DE] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-bold">
                {selected?.receipt_code ?? (canWrite ? 'Tạo phiếu nháp' : 'Chi tiết phiếu nhập')}
              </h2>
              {selected && (
                <p className="mt-1 text-xs font-bold">
                  {inventoryStatusLabel(selected.receipt_status)}
                </p>
              )}
            </div>
            {selected && canWrite && (
              <Button
                variant="secondary"
                type="button"
                disabled={saving}
                onClick={() => {
                  if (canDiscard()) resetDraftForm();
                }}
              >
                Phiếu mới
              </Button>
            )}
          </div>
          {canWrite || selected ? (
            <form onSubmit={saveReceipt} className="mt-5 space-y-4">
              <fieldset disabled={saving} className="contents">
                <ActiveSupplierPicker
                  query={supplierQuery}
                  value={supplierId}
                  onChange={setSupplierId}
                  disabled={!canWrite || (selected !== null && !isDraft)}
                />
                {selected && (
                  <div className="rounded bg-[#F5F6F2] p-3 text-sm">
                    <p>Kho vận hành: #{selected.warehouse_id}</p>
                    <p>Tạo lúc: {formatVietnamDateTime(selected.created_at)}</p>
                    <p>Người tạo: #{selected.created_by_account_id}</p>
                    <p>
                      Người xác nhận:{' '}
                      {selected.confirmed_by_account_id
                        ? '#' + selected.confirmed_by_account_id
                        : '—'}
                    </p>
                  </div>
                )}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">
                      SKU, số lượng nhận và giá vốn VND *
                    </span>
                    {canWrite && (selected === null || isDraft) && (
                      <Button
                        variant="secondary"
                        type="button"
                        disabled={saving}
                        onClick={() => setItems((current) => [...current, emptyItem()])}
                      >
                        + Dòng
                      </Button>
                    )}
                  </div>
                  {items.map((item, index) => (
                    <div key={index} className="space-y-2 rounded border border-[#E2E5DE] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {item.product_id > 0 ? (
                          <ReceiptProductLabel productId={item.product_id} />
                        ) : (
                          <p className="text-sm text-[#606863]">Chưa chọn SKU</p>
                        )}
                        {canWrite && (selected === null || isDraft) && (
                          <Button
                            variant="secondary"
                            type="button"
                            aria-label={'Chọn SKU dòng ' + (index + 1)}
                            onClick={() => setPickingRow(index)}
                          >
                            {item.product_id ? 'Đổi SKU' : 'Chọn SKU'}
                          </Button>
                        )}
                      </div>
                      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
                        <Label className="min-w-0 text-xs">
                          Số lượng nhận
                          <Input
                            variant="plain"
                            type="number"
                            min="1"
                            step="1"
                            required
                            disabled={!canWrite || (selected !== null && !isDraft)}
                            aria-label={'Số lượng nhận dòng ' + (index + 1)}
                            value={item.quantity_received}
                            onChange={(event) =>
                              setItem(index, { quantity_received: Number(event.target.value) })
                            }
                            className="mt-1 w-full border border-[#D9DDD6] px-2 py-2 text-sm disabled:bg-[#F5F6F2]"
                          />
                        </Label>
                        <Label className="min-w-0 text-xs">
                          Giá vốn VND
                          <Input
                            variant="plain"
                            type="number"
                            min="0"
                            step="1"
                            required
                            disabled={!canWrite || (selected !== null && !isDraft)}
                            aria-label={'Giá vốn VND dòng ' + (index + 1)}
                            value={item.unit_cost}
                            onChange={(event) =>
                              setItem(index, { unit_cost: Number(event.target.value) })
                            }
                            placeholder="Giá vốn"
                            className="mt-1 w-full border border-[#D9DDD6] px-2 py-2 text-sm disabled:bg-[#F5F6F2]"
                          />
                        </Label>
                        {canWrite && (selected === null || isDraft) && (
                          <Button
                            variant="destructive"
                            type="button"
                            disabled={items.length === 1 || saving}
                            onClick={() =>
                              setItems((current) =>
                                current.filter((_, itemIndex) => itemIndex !== index),
                              )
                            }
                            aria-label={'Xóa dòng ' + (index + 1)}
                          >
                            ×
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {selected && (
                  <div className="rounded-lg bg-[#FAF4DF] p-3 text-sm">
                    <h3 className="font-semibold">Đối chiếu phiếu nhập</h3>
                    <p>
                      {items.length} dòng · Tổng{' '}
                      {items.reduce((sum, item) => sum + item.quantity_received, 0)} sản phẩm
                    </p>
                    <p>
                      {dirty
                        ? 'Có thay đổi chưa lưu. Lưu bản nháp trước khi xác nhận.'
                        : 'Đang xem dữ liệu đã lưu.'}
                    </p>
                  </div>
                )}
                {canWrite && (selected === null || isDraft) && (
                  <Button variant="default" disabled={saving} className="w-full">
                    {saving ? 'Đang lưu...' : selected ? 'Lưu bản nháp' : 'Tạo bản nháp'}
                  </Button>
                )}
              </fieldset>
            </form>
          ) : (
            <p className="mt-5 text-sm text-[#606863]">
              Chọn phiếu trong danh sách để xem chi tiết. Bạn đang ở chế độ chỉ đọc.
            </p>
          )}
          {canWrite && selected && isDraft && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button
                variant="default"
                type="button"
                disabled={saving}
                onClick={() => void runAction('CONFIRM')}
              >
                Xác nhận nhập kho
              </Button>
              <Button
                variant="destructive"
                type="button"
                disabled={saving}
                onClick={() => void runAction('CANCEL')}
              >
                Hủy phiếu
              </Button>
            </div>
          )}
          {selected?.receipt_status === 'CONFIRMED' && (
            <ReceiptCorrectionPanel
              key={selected.receipt_id}
              receipt={selected}
              canWrite={canWrite}
              onChanged={list.reload}
            />
          )}
        </aside>
      </div>
      {pickingRow !== null && (
        <ProductPicker
          excludedIds={items
            .filter((_, index) => index !== pickingRow)
            .map((item) => item.product_id)}
          onClose={() => setPickingRow(null)}
          onSelect={(product) => {
            setItem(pickingRow, { product_id: product.product_id });
            setPickingRow(null);
          }}
        />
      )}
    </div>
  );
};

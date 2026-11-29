import { useSuppliers } from '@/features/inventory/hooks/useSuppliers';
import React from 'react';
import { InventoryStatusBadge } from '../../features/inventory/components/InventoryStatusBadge';
import { inventoryStatusLabel } from '../../features/inventory/model/inventoryLabels';
import type { SupplierStatus } from '../../features/inventory/types';
import { Modal } from '../../shared/components/DialogPanels';
import { PaginationControls } from '../../shared/components/PaginationControls';
import { QueryFeedback } from '../../shared/components/QueryFeedback';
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

export const AdminSuppliersView: React.FC<{
  showToast: (msg: string) => void;
  onNavigateTab?: (tab: string, breadcrumb: string) => void;
  canWrite: boolean;
}> = ({ showToast, onNavigateTab, canWrite }) => {
  const {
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
  } = useSuppliers({ showToast, canWrite });
  return (
    <div className="space-y-6">
      {detail && (
        <Modal title={detail.name} onClose={() => setDetail(null)}>
          <dl className="space-y-3">
            <div>
              <dt>Mã nhà cung cấp</dt>
              <dd className="font-mono">{detail.code}</dd>
            </div>
            <div>
              <dt>Điện thoại</dt>
              <dd>{detail.phone ?? '—'}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{detail.email ?? '—'}</dd>
            </div>
            <div>
              <dt>Trạng thái</dt>
              <dd>
                <InventoryStatusBadge status={detail.status} />
              </dd>
            </div>
          </dl>
        </Modal>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1B5038]">
            Nhà cung cấp
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold">Nhà cung cấp</h1>
          <p className="mt-2 text-sm text-[#606863]">
            Quản lý mã, thông tin liên hệ và trạng thái sử dụng.
          </p>
        </div>
        {onNavigateTab && (
          <Button
            variant="secondary"
            type="button"
            onClick={() => onNavigateTab('inward', 'Phiếu nhập')}
          >
            Phiếu nhập
          </Button>
        )}
      </div>
      <QueryFeedback loading={list.loading} error={list.error} onRetry={list.reload} />
      {error && (
        <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setQueryText(queryInput.trim());
        }}
        className="flex flex-wrap gap-3 rounded-lg border border-[#E2E5DE] bg-white p-4"
      >
        <Input
          variant="compact"
          aria-label="Mã, tên, email hoặc điện thoại"
          value={queryInput}
          onChange={(event) => setQueryInput(event.target.value)}
          placeholder="Mã, tên, email hoặc điện thoại"
          className="min-w-64 flex-1"
        />
        <NativeSelect
          variant="compact"
          aria-label="Trạng thái nhà cung cấp"
          value={status}
          onChange={(event) => {
            setPage(1);
            setStatus(event.target.value as SupplierStatus | '');
          }}
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">{inventoryStatusLabel('ACTIVE')}</option>
          <option value="INACTIVE">{inventoryStatusLabel('INACTIVE')}</option>
        </NativeSelect>
        <Button variant="default">Tìm</Button>
      </form>

      {canWrite && (
        <form onSubmit={save} className="space-y-4 rounded-lg border border-[#E2E5DE] bg-white p-5">
          <fieldset disabled={saving} className="contents">
            <div className="flex justify-between">
              <h2 className="font-serif text-xl font-bold">
                {editingId === null ? 'Thêm nhà cung cấp' : 'Sửa Supplier #' + editingId}
              </h2>
              {editingId !== null && (
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => {
                    if (!saving && canDiscard()) resetForm();
                  }}
                >
                  Hủy sửa
                </Button>
              )}
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              <Label className="space-y-1">
                <span className="text-xs font-semibold">Tên *</span>
                <Input
                  className="w-full"
                  variant="compact"
                  required
                  maxLength={255}
                  value={form.name}
                  onChange={(event) => setField('name', event.target.value)}
                />
              </Label>
              <Label className="space-y-1">
                <span className="text-xs font-semibold">Điện thoại</span>
                <Input
                  className="w-full"
                  variant="compact"
                  maxLength={20}
                  value={form.phone ?? ''}
                  onChange={(event) => setField('phone', event.target.value || null)}
                />
              </Label>
              <Label className="space-y-1">
                <span className="text-xs font-semibold">Email</span>
                <Input
                  className="w-full"
                  variant="compact"
                  type="email"
                  maxLength={254}
                  value={form.email ?? ''}
                  onChange={(event) => setField('email', event.target.value || null)}
                />
              </Label>
              <Label className="space-y-1">
                <span className="text-xs font-semibold">Trạng thái</span>
                <NativeSelect
                  className="w-full"
                  variant="compact"
                  required
                  value={form.status}
                  onChange={(event) => setField('status', event.target.value as SupplierStatus)}
                >
                  <option value="ACTIVE">{inventoryStatusLabel('ACTIVE')}</option>
                  <option value="INACTIVE">{inventoryStatusLabel('INACTIVE')}</option>
                </NativeSelect>
              </Label>
            </div>
            <Button variant="default" disabled={saving}>
              {saving ? 'Đang lưu...' : editingId === null ? 'Tạo nhà cung cấp' : 'Lưu thay đổi'}
            </Button>
          </fieldset>
        </form>
      )}

      <div className="overflow-x-auto rounded-lg border border-[#E2E5DE] bg-white">
        {list.loading ? (
          <div className="p-10 text-center text-sm">Đang tải...</div>
        ) : list.error ? null : rows.length === 0 ? (
          <QueryFeedback empty filtered={Boolean(queryText || status)} />
        ) : (
          <Table className="min-w-full text-left text-sm">
            <TableHeader className="bg-[#F5F6F2] text-xs uppercase text-[#606863]">
              <TableRow>
                <TableHead className="px-4 py-3">Mã</TableHead>
                <TableHead className="px-4 py-3">Nhà cung cấp</TableHead>
                <TableHead className="px-4 py-3">Liên hệ</TableHead>
                <TableHead className="px-4 py-3">Trạng thái</TableHead>
                <TableHead className="px-4 py-3" />
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-[#E2E5DE]">
              {rows.map((supplier) => (
                <TableRow key={supplier.supplier_id}>
                  <TableCell className="px-4 py-3 font-mono">{supplier.code}</TableCell>
                  <TableCell className="px-4 py-3">
                    <strong>{supplier.name}</strong>
                    <p className="text-xs text-[#606863]">#{supplier.supplier_id}</p>
                  </TableCell>
                  <TableCell className="px-4 py-3 text-xs">
                    {supplier.phone ?? '—'}
                    <br />
                    {supplier.email ?? '—'}
                  </TableCell>
                  <TableCell className="px-4 py-3 font-bold">
                    <InventoryStatusBadge status={supplier.status} />
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <Button variant="secondary" type="button" onClick={() => setDetail(supplier)}>
                      Chi tiết
                    </Button>
                    {canWrite && (
                      <Button
                        variant="secondary"
                        type="button"
                        onClick={() => startEdit(supplier)}
                        className="ml-2"
                      >
                        Sửa
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
      {meta && meta.total_pages > 1 && (
        <PaginationControls meta={meta} loading={list.loading} onPage={setPage} />
      )}
    </div>
  );
};

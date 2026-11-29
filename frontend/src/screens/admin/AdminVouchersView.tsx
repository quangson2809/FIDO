import { Button } from '../../shared/ui/button';
import { Input } from '../../shared/ui/input';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../shared/ui/table';
import { useCallback, useState } from 'react';
import { useRemoteQuery } from '../../shared/hooks/useRemoteQuery';
import { PaginationControls } from '../../shared/components/PaginationControls';
import { QueryFeedback } from '../../shared/components/QueryFeedback';
import { voucherService } from '../../features/promotion/api/service';
import { VoucherForm } from '../../features/promotion/components/VoucherForm';
import { voucherStatusLabel } from '../../features/promotion/model/voucherFormModel';
import type { VoucherDetail } from '../../features/promotion/types';

export function AdminVouchersView({
  canWrite,
  showToast,
}: {
  canWrite: boolean;
  showToast: (message: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<{ voucher: VoucherDetail | null } | null>(null);
  const list = useRemoteQuery(useCallback(() => voucherService.list(query, page), [query, page]));
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl">Mã giảm giá</h1>
          <p>Quản lý ưu đãi tiền hàng, điều kiện và lượt sử dụng.</p>
        </div>
        {canWrite && (
          <Button variant="default" onClick={() => setEditing({ voucher: null })}>
            Tạo mã giảm giá
          </Button>
        )}
      </header>
      <form
        className="flex gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setQuery(search.trim());
          list.reload();
        }}
      >
        <Input
          variant="default"
          aria-label="Tìm mã giảm giá"
          className="min-w-0"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm mã giảm giá"
        />
        <Button variant="secondary">Tìm</Button>
      </form>
      <QueryFeedback
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        empty={!list.loading && !list.error && list.data?.data.length === 0}
        filtered={Boolean(query)}
      />
      {!list.loading && !list.error && (
        <div className="overflow-x-auto rounded border bg-white">
          <Table className="min-w-full text-left text-sm">
            <TableHeader>
              <TableRow>
                {['Mã', 'Mức giảm', 'Hiệu lực', 'Lượt đang tính', 'Trạng thái', 'Thao tác'].map(
                  (label) => (
                    <TableHead key={label} className="p-3">
                      {label}
                    </TableHead>
                  ),
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.data?.data.map((v) => (
                <TableRow key={v.id} className="border-t">
                  <TableCell className="p-3 font-semibold">{v.code}</TableCell>
                  <TableCell className="p-3">
                    {(v.discount_type === 'PERCENT'
                      ? v.discount_value / 100
                      : v.discount_value
                    ).toLocaleString('vi-VN')}
                    {v.discount_type === 'PERCENT' ? '%' : '₫'}
                  </TableCell>
                  <TableCell className="p-3">
                    {v.starts_at ? new Date(v.starts_at).toLocaleString('vi-VN') : 'Chưa cấu hình'}
                    <br />
                    {v.ends_at && new Date(v.ends_at).toLocaleString('vi-VN')}
                  </TableCell>
                  <TableCell className="p-3">
                    {v.usage_count} / {v.usage_limit ?? '∞'}
                  </TableCell>
                  <TableCell className="p-3">
                    {v.effective_status === 'EXHAUSTED'
                      ? 'Hết lượt sử dụng'
                      : v.effective_status === 'SCHEDULED'
                        ? 'Chưa đến thời gian'
                        : voucherStatusLabel[v.effective_status ?? v.status]}
                  </TableCell>
                  <TableCell className="p-3">
                    <Button variant="secondary" onClick={() => setEditing({ voucher: v })}>
                      {canWrite ? 'Xem / Sửa' : 'Chi tiết'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <PaginationControls meta={list.data?.meta} loading={list.loading} onPage={setPage} />
      {editing && (
        <VoucherForm
          voucher={editing.voucher}
          canWrite={canWrite}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            list.reload();
            showToast('Đã lưu mã giảm giá.');
          }}
        />
      )}
    </div>
  );
}

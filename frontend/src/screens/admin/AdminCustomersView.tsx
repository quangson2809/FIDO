import { Input } from '../../shared/ui/input';
import { Button } from '../../shared/ui/button';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../shared/ui/table';
import { Label } from '../../shared/ui/label';
import { Textarea } from '../../shared/ui/textarea';
import { PageHeader } from '../../shared/components/PageHeader';
import { useAuthSession } from '../../features/auth/session/useAuthSession';
import { canWriteAdminModule } from '../../features/auth/session/adminAccessPolicy';
import { getApiErrorMessage } from '../../services/http/apiError';
import { formatVietnamDateTime } from '../../shared/time/formatVietnamDateTime';
import { accountStatusLabel } from '../../features/adminAccess/model/accountLabels';
import { useRemoteQuery } from '../../shared/hooks/useRemoteQuery';
import { QueryFeedback } from '../../shared/components/QueryFeedback';
import { PaginationControls } from '../../shared/components/PaginationControls';
import { Modal } from '../../shared/components/DialogPanels';
import React, { useCallback, useState } from 'react';
import { customerAdminApi } from '../../features/adminAccess/api/customerAdminApi';

interface AdminCustomersViewProps {
  initialCustomerId?: number;
  onSelectCustomer?: (customerId: number) => void;
  onCloseDetail?: () => void;
  showToast: (msg: string) => void;
}

export const AdminCustomersView: React.FC<AdminCustomersViewProps> = ({
  initialCustomerId,
  onSelectCustomer,
  onCloseDetail,
}) => {
  const [queryDraft, setQueryDraft] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [localCustomerId, setLocalCustomerId] = useState<number | null>(null);
  const list = useRemoteQuery(
    useCallback(
      () => customerAdminApi.getCustomers({ q: query || undefined, page, page_size: 20 }),
      [query, page],
    ),
  );
  const customers = list.data?.data ?? [];
  const loading = list.loading;
  const openDetail = (id: number) =>
    onSelectCustomer ? onSelectCustomer(id) : setLocalCustomerId(id);
  const closeDetail = () => {
    setLocalCustomerId(null);
    onCloseDetail?.();
  };
  const detailId = initialCustomerId ?? localCustomerId;

  return (
    <section className="space-y-6">
      <PageHeader
        eyebrow="Tài khoản khách hàng"
        title="Khách hàng"
        titleClassName="text-[#0B2419]"
        description="Tra cứu thông tin liên hệ, địa chỉ và lịch sử mua hàng của khách hàng."
      />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          list.reload();
          setQuery(queryDraft.trim());
        }}
        className="flex max-w-2xl gap-3"
      >
        <Input
          variant="compact"
          aria-label="Tìm theo số điện thoại hoặc email"
          value={queryDraft}
          onChange={(event) => setQueryDraft(event.target.value)}
          placeholder="Tìm theo số điện thoại hoặc email"
          className="min-w-0 flex-1 bg-white"
        />
        <Button variant="default" type="submit">
          Tìm
        </Button>
      </form>

      <QueryFeedback error={list.error} onRetry={list.reload} />

      <div className="overflow-x-auto border border-[#E8E9E3] bg-white">
        <Table className="w-full text-left text-sm">
          <TableHeader className="bg-[#F5F6F2] text-xs uppercase text-[#687069]">
            <TableRow>
              <TableHead className="px-4 py-3">ID</TableHead>
              <TableHead className="px-4 py-3">Điện thoại</TableHead>
              <TableHead className="px-4 py-3">Email</TableHead>
              <TableHead className="px-4 py-3">Số đơn</TableHead>
              <TableHead className="px-4 py-3">Đơn gần nhất</TableHead>
              <TableHead className="px-4 py-3" />
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-[#E8E9E3]">
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="px-4 py-8 text-center text-[#687069]">
                  Đang tải...
                </TableCell>
              </TableRow>
            ) : list.error ? null : customers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="px-4 py-8 text-center text-[#687069]">
                  Không có khách hàng phù hợp.
                </TableCell>
              </TableRow>
            ) : (
              customers.map((customer) => (
                <TableRow key={customer.account_id}>
                  <TableCell className="px-4 py-3 font-mono">#{customer.account_id}</TableCell>
                  <TableCell className="px-4 py-3 font-semibold">{customer.phone}</TableCell>
                  <TableCell className="px-4 py-3">{customer.email ?? '—'}</TableCell>
                  <TableCell className="px-4 py-3">{customer.order_count}</TableCell>
                  <TableCell className="px-4 py-3">
                    {formatVietnamDateTime(customer.last_order_at)}
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <Button
                      variant="secondary"
                      type="button"
                      onClick={() => void openDetail(customer.account_id)}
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
      {detailId && <CustomerDetail key={detailId} customerId={detailId} onClose={closeDetail} />}
    </section>
  );
};

function CustomerDetail({ customerId, onClose }: { customerId: number; onClose: () => void }) {
  const query = useRemoteQuery(
    useCallback(() => customerAdminApi.getCustomer(customerId), [customerId]),
  );
  const detail = query.data;
  const { profile, permissionCodes } = useAuthSession();
  const canWrite = canWriteAdminModule('customers', profile, permissionCodes);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const change = async (status: 'ACTIVE' | 'LOCKED') => {
    if (busy || !reason.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await customerAdminApi.changeCustomerStatus(customerId, status, reason.trim());
      setReason('');
      query.reload();
    } catch (cause: unknown) {
      setError(getApiErrorMessage(cause, 'Không thể đổi trạng thái khách hàng.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="Hồ sơ khách hàng" onClose={onClose}>
      <QueryFeedback loading={query.loading} error={query.error} onRetry={query.reload} />
      {detail && (
        <div className="space-y-4">
          <h3>{detail.account.phone}</h3>
          <p>{detail.account.email ?? 'Không có email'}</p>
          <p>Trạng thái: {accountStatusLabel(detail.account.status)}</p>
          {error && <p role="alert">{error}</p>}
          {canWrite && (
            <fieldset disabled={busy} className="space-y-3">
              <Label>
                Lý do khóa / mở khóa
                <Textarea
                  variant="default"

                  required
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Label>
              <Button
                variant="secondary"
                type="button"

                disabled={!reason.trim() || !['ACTIVE', 'LOCKED'].includes(detail.account.status)}
                onClick={() =>
                  void change(detail.account.status === 'LOCKED' ? 'ACTIVE' : 'LOCKED')
                }
              >
                {busy
                  ? 'Đang xử lý…'
                  : detail.account.status === 'LOCKED'
                    ? 'Mở khóa tài khoản'
                    : 'Khóa tài khoản'}
              </Button>
            </fieldset>
          )}
          <h3>Địa chỉ</h3>
          {detail.addresses.length ? (
            detail.addresses.map((address) => (
              <p key={address.address_id}>{address.address_text}</p>
            ))
          ) : (
            <p>Chưa có địa chỉ.</p>
          )}
          <h3>Đơn hàng gần đây</h3>
          {detail.orders.length ? (
            detail.orders.map((order) => (
              <p key={order.order_id}>
                {order.order_code} · {accountStatusLabel(order.order_status)} ·{' '}
                {order.total.toLocaleString('vi-VN')}₫
              </p>
            ))
          ) : (
            <p>Chưa có đơn hàng.</p>
          )}
        </div>
      )}
    </Modal>
  );
}

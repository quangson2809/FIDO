import { Input } from '../../../shared/ui/input';
import { Button } from '../../../shared/ui/button';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../../shared/ui/table';
import { PageHeader } from '../../../shared/components/PageHeader';
import { formatVietnamDateTime } from '../../../shared/utils/formatVietnamDateTime';
import { useRemoteQuery } from '../../../shared/hooks/useRemoteQuery';
import { QueryFeedback } from '../../../shared/components/QueryFeedback';
import { PaginationControls } from '../../../shared/components/PaginationControls';
import React, { useCallback, useState } from 'react';
import { auditApi } from '../api/auditApi';

export const AdminAuditPage: React.FC<{ showToast: (msg: string) => void }> = () => {
  const [actionDraft, setActionDraft] = useState('');
  const [targetTypeDraft, setTargetTypeDraft] = useState('');
  const [action, setAction] = useState('');
  const [targetType, setTargetType] = useState('');
  const [page, setPage] = useState(1);
  const query = useRemoteQuery(
    useCallback(
      () =>
        auditApi.getAuditLogs({
          action: action || undefined,
          entity_type: targetType || undefined,
          page,
          page_size: 20,
        }),
      [action, targetType, page],
    ),
  );
  const logs = query.data?.data ?? [];
  const loading = query.loading;

  return (
    <section className="space-y-6">
      <PageHeader
        eyebrow="Nhật ký thao tác"
        title="Nhật ký hệ thống"
        description="Tra cứu ai đã thực hiện thao tác, đối tượng bị tác động và thời điểm ghi nhận. Thời gian hiển thị theo múi giờ Việt Nam."
      />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          query.reload();
          setAction(actionDraft.trim());
          setTargetType(targetTypeDraft.trim());
        }}
        className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
      >
        <Input
          variant="compact"
          aria-label="Mã hành động"
          value={actionDraft}
          onChange={(event) => setActionDraft(event.target.value)}
          placeholder="Mã hành động, ví dụ ORDER_CONFIRM"
          className="bg-white"
        />
        <Input
          variant="compact"
          aria-label="Loại đối tượng"
          value={targetTypeDraft}
          onChange={(event) => setTargetTypeDraft(event.target.value)}
          placeholder="Loại đối tượng, ví dụ ORDER"
          className="bg-white"
        />
        <Button variant="default" type="submit">
          Lọc
        </Button>
      </form>
      <QueryFeedback error={query.error} onRetry={query.reload} />
      <div className="overflow-x-auto border border-[#E8E9E3] bg-white">
        <Table className="w-full text-left text-sm">
          <TableHeader className="bg-[#F5F6F2] text-xs uppercase text-[#687069]">
            <TableRow>
              <TableHead className="px-4 py-3">Thời gian</TableHead>
              <TableHead className="px-4 py-3">Người thực hiện</TableHead>
              <TableHead className="px-4 py-3">Hành động</TableHead>
              <TableHead className="px-4 py-3">Đối tượng</TableHead>
              <TableHead className="px-4 py-3">Mô tả</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-[#E8E9E3]">
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="px-4 py-8 text-center">
                  Đang tải...
                </TableCell>
              </TableRow>
            ) : query.error ? null : logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="px-4 py-8 text-center text-[#687069]">
                  Không có nhật ký phù hợp.
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="whitespace-nowrap px-4 py-3">
                    {formatVietnamDateTime(log.created_at)}
                  </TableCell>
                  <TableCell className="px-4 py-3 font-mono">
                    {log.actor_account_id == null ? 'Hệ thống' : `#${log.actor_account_id}`}
                  </TableCell>
                  <TableCell className="px-4 py-3 font-mono text-xs font-bold">
                    {log.action}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <span className="font-semibold">{log.entity_type}</span>
                    <span className="ml-1 font-mono text-xs text-[#687069]"> {log.entity_id}</span>
                  </TableCell>
                  <TableCell className="max-w-xl break-words px-4 py-3 text-[#606863]">
                    {log.before_data == null && log.after_data == null ? (
                      <span>Không có dữ liệu thay đổi.</span>
                    ) : (
                      <details>
                        <summary className="cursor-pointer font-semibold">Xem thay đổi</summary>
                        <dl className="mt-3 space-y-3">
                          <div>
                            <dt className="font-semibold">Trước thay đổi</dt>
                            <dd>
                              <pre className="mt-1 max-h-60 max-w-xs overflow-auto whitespace-pre-wrap break-words rounded bg-[#F5F6F2] p-3 text-xs">
                                {JSON.stringify(log.before_data, null, 2)}
                              </pre>
                            </dd>
                          </div>
                          <div>
                            <dt className="font-semibold">Sau thay đổi</dt>
                            <dd>
                              <pre className="mt-1 max-h-60 max-w-xs overflow-auto whitespace-pre-wrap break-words rounded bg-[#F5F6F2] p-3 text-xs">
                                {JSON.stringify(log.after_data, null, 2)}
                              </pre>
                            </dd>
                          </div>
                        </dl>
                      </details>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <PaginationControls meta={query.data?.meta} loading={loading} onPage={setPage} />
      <p className="text-xs text-[#687069]">Nhật ký chỉ dùng để tra cứu.</p>
    </section>
  );
};

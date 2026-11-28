import { formatVietnamDateTime } from '../../shared/time/formatVietnamDateTime';
import { useRemoteQuery } from '../../shared/hooks/useRemoteQuery';
import { QueryFeedback } from '../../shared/admin/QueryFeedback';
import { Pagination } from '../../shared/admin/Pagination';
import React, { useCallback, useState } from 'react';
import { adminAccessService } from '../../features/adminAccess/api/service';

export const AdminAuditView: React.FC<{ showToast: (msg: string) => void }> = () => {
  const [actionDraft, setActionDraft] = useState('');
  const [targetTypeDraft, setTargetTypeDraft] = useState('');
  const [action, setAction] = useState('');
  const [targetType, setTargetType] = useState('');
  const [page, setPage] = useState(1);
  const query = useRemoteQuery(
    useCallback(
      () =>
        adminAccessService.getAuditLogs({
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
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1B5038]">Nhật ký thao tác</p>
        <h1 className="mt-1 font-serif text-3xl">Nhật ký hệ thống</h1>
        <p className="mt-2 max-w-3xl text-sm text-[#606863]">
          Tra cứu ai đã thực hiện thao tác, đối tượng bị tác động và thời điểm ghi nhận. Thời gian
          hiển thị theo múi giờ Việt Nam.
        </p>
      </header>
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
        <input
          aria-label="Mã hành động"
          value={actionDraft}
          onChange={(event) => setActionDraft(event.target.value)}
          placeholder="Mã hành động, ví dụ ORDER_CONFIRM"
          className="border border-[#D9DDD6] bg-white px-3 py-2 text-sm"
        />
        <input
          aria-label="Loại đối tượng"
          value={targetTypeDraft}
          onChange={(event) => setTargetTypeDraft(event.target.value)}
          placeholder="Loại đối tượng, ví dụ ORDER"
          className="border border-[#D9DDD6] bg-white px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="bg-[#0B2419] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white"
        >
          Lọc
        </button>
      </form>
      <QueryFeedback error={query.error} onRetry={query.reload} />
      <div className="overflow-x-auto border border-[#E8E9E3] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F6F2] text-xs uppercase text-[#687069]">
            <tr>
              <th className="px-4 py-3">Thời gian</th>
              <th className="px-4 py-3">Người thực hiện</th>
              <th className="px-4 py-3">Hành động</th>
              <th className="px-4 py-3">Đối tượng</th>
              <th className="px-4 py-3">Mô tả</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E9E3]">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center">
                  Đang tải...
                </td>
              </tr>
            ) : query.error ? null : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#687069]">
                  Không có nhật ký phù hợp.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap px-4 py-3">
                    {formatVietnamDateTime(log.created_at)}
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {log.actor_account_id == null ? 'Hệ thống' : `#${log.actor_account_id}`}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-bold">{log.action}</td>
                  <td className="px-4 py-3">
                    <span className="font-semibold">{log.entity_type}</span>
                    <span className="ml-1 font-mono text-xs text-[#687069]">{' '}{log.entity_id}</span>
                  </td>
                  <td className="max-w-xl break-words px-4 py-3 text-[#606863]">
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
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination meta={query.data?.meta} loading={loading} onPage={setPage} />
      <p className="text-xs text-[#687069]">Nhật ký chỉ dùng để tra cứu.</p>
    </section>
  );
};

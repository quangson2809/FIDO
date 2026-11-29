import type { ApiClientError } from '../../services/http/apiError';
import { Button } from '../ui/button';

interface QueryFeedbackProps {
  variant?: 'admin' | 'storefront';
  loading?: boolean;
  error?: ApiClientError | string | null;
  empty?: boolean;
  filtered?: boolean;
  onRetry?: () => void;
}

export function QueryFeedback({
  variant = 'admin',
  loading,
  error,
  empty = false,
  filtered = false,
  onRetry,
}: QueryFeedbackProps) {
  if (variant === 'storefront') {
    if (loading)
      return (
        <p
          role="status"
          className="border border-border-subtle bg-surface-ivory p-6 text-sm text-muted-grey"
        >
          Đang tải dữ liệu...
        </p>
      );
    if (!error) return null;
    return (
      <div role="alert" className="border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        <p>{typeof error === 'string' ? error : error.message}</p>
        {onRetry && (
          <Button type="button" variant="secondary" onClick={onRetry} className="mt-3">
            Thử lại
          </Button>
        )}
      </div>
    );
  }
  if (loading)
    return (
      <div role="status" className="admin-state">
        Đang tải dữ liệu…
      </div>
    );
  if (error)
    return (
      <div role="alert" className="admin-state admin-error">
        <strong>
          {typeof error !== 'string' && error.status === 403
            ? 'Bạn không có quyền thực hiện thao tác này.'
            : 'Không thể hoàn thành yêu cầu.'}
        </strong>
        <p>{typeof error === 'string' ? error : error.message}</p>
        {onRetry && (
          <Button type="button" variant="secondary" onClick={onRetry}>
            Thử lại
          </Button>
        )}
      </div>
    );
  if (empty)
    return (
      <div role="status" className="admin-state">
        {filtered ? 'Không có kết quả phù hợp. Hãy thay đổi bộ lọc.' : 'Chưa có dữ liệu.'}
      </div>
    );
  return null;
}

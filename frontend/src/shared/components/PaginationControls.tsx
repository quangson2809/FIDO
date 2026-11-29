import { Pagination } from '../ui/pagination';
import { Button } from '../ui/button';
import type { PaginationMeta } from '../../types/api';
export function PaginationControls({
  meta,
  loading,
  onPage,
}: {
  meta: PaginationMeta | null | undefined;
  loading?: boolean;
  onPage: (page: number) => void;
}) {
  if (!meta) return null;
  return (
    <Pagination className="admin-pagination">
      <span>
        {meta.total} kết quả · Trang {meta.page} / {Math.max(1, meta.total_pages)}
      </span>
      <div>
        <Button
          type="button"
          variant="secondary"
          disabled={loading || meta.page <= 1}
          onClick={() => onPage(meta.page - 1)}
        >
          Trước
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={loading || meta.page >= meta.total_pages}
          onClick={() => onPage(meta.page + 1)}
        >
          Sau
        </Button>
      </div>
    </Pagination>
  );
}

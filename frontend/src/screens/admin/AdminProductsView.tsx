import { Input } from '../../shared/ui/input';
import { NativeSelect } from '../../shared/ui/native-select';
import { Button } from '../../shared/ui/button';
import React, { useCallback, useState } from 'react';
import { PaginationControls } from '../../shared/components/PaginationControls';
import { QueryFeedback } from '../../shared/components/QueryFeedback';
import { useRemoteQuery } from '../../shared/hooks/useRemoteQuery';
import { catalogService } from '../../features/catalog/api/service';
import { adminProductService } from '../../features/catalog/api/adminService';
import { AdminProductTable } from '../../features/catalog/components/AdminProductTable';
import { Link } from 'react-router-dom';
import { ADMIN_PRODUCT_CREATE_PATH } from '../../routes/paths';
import type { ProductStatus } from '../../features/catalog/types';
import { getApiErrorMessage } from '../../services/http/apiError';

interface AdminProductsViewProps {
  onSelectProduct?: (id: string) => void;
  onEditProduct?: (id: string) => void;
  onNavigateTab?: (tab: string, breadcrumb: string) => void;
  canWrite: boolean;
  lastCreatedId: number | null;
}

const optionalId = (value: string): number | null | undefined => {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
};

export const AdminProductsView: React.FC<AdminProductsViewProps> = ({
  onSelectProduct,
  onEditProduct,
  onNavigateTab,
  canWrite,
  lastCreatedId,
}) => {
  const metadata = useRemoteQuery(catalogService.getMeta);
  const catalogMeta = metadata.data;
  const [queryInput, setQueryInput] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<ProductStatus | ''>('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [parentFilterInput, setParentFilterInput] = useState('');
  const [parentFilter, setParentFilter] = useState<number | ''>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const list = useRemoteQuery(
    useCallback(
      () =>
        adminProductService.getProducts({
          q: query || undefined,
          category_id: categoryId ? Number(categoryId) : undefined,
          brand_id: brandId ? Number(brandId) : undefined,
          parent_product_id: parentFilter === '' ? undefined : parentFilter,
          status: status || undefined,
          page,
          page_size: pageSize,
        }),
      [query, categoryId, brandId, parentFilter, status, page, pageSize],
    ),
  );
  const products = list.data?.data ?? [];
  const pagination = list.data?.meta ?? null;
  const [error, setError] = useState<string | null>(null);
  const requestSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const parent = optionalId(parentFilterInput);
    if (parent === undefined) {
      setError('Bộ lọc Sản phẩm cha phải là số nguyên dương.');
      return;
    }
    setPage(1);
    setQuery(queryInput.trim());
    setParentFilter(parent ?? '');
    setError(null);
  };

  const openProduct = (id: number, edit = false) => {
    const callback = edit ? (onEditProduct ?? onSelectProduct) : (onSelectProduct ?? onEditProduct);
    if (callback) callback(String(id));
    else onNavigateTab?.('product-detail', 'Chi tiết Sản phẩm #' + id);
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold">Sản phẩm</h1>
          <p className="mt-1 text-sm text-[#606863]">
            Quản lý sản phẩm độc lập và sản phẩm con, mỗi sản phẩm có SKU, giá và ảnh riêng.
          </p>
        </div>
        {canWrite && (
          <Link to={ADMIN_PRODUCT_CREATE_PATH} className="action-primary">
            Thêm sản phẩm
          </Link>
        )}
      </header>

      {error && (
        <div role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {metadata.error && (
        <QueryFeedback
          error={getApiErrorMessage(metadata.error, 'Không thể tải danh mục và thương hiệu.')}
          onRetry={metadata.reload}
        />
      )}

      <form
        onSubmit={requestSearch}
        className="flex flex-wrap gap-2 rounded-xl border border-[#E2E5DE] bg-white p-3"
      >
        <Input
          variant="plain"
          aria-label="Tìm sản phẩm"
          placeholder="Tìm theo tên hoặc SKU"
          value={queryInput}
          onChange={(event) => setQueryInput(event.target.value)}
          className="min-w-48 flex-1 border border-[#D9DDD6] px-3 py-2 text-sm"
        />
        <NativeSelect
          variant="plain"
          aria-label="Lọc trạng thái"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as ProductStatus | '');
            setPage(1);
          }}
          className="border border-[#D9DDD6] bg-white px-3 py-2 text-sm"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="DRAFT">Bản nháp</option>
          <option value="ACTIVE">Đang bán</option>
          <option value="INACTIVE">Ngừng bán</option>
          <option value="ARCHIVED">Đã lưu trữ</option>
        </NativeSelect>
        <NativeSelect
          variant="plain"
          aria-label="Lọc danh mục"
          value={categoryId}
          onChange={(event) => {
            setCategoryId(event.target.value);
            setPage(1);
          }}
          className="border border-[#D9DDD6] bg-white px-3 py-2 text-sm"
        >
          <option value="">Tất cả danh mục</option>
          {catalogMeta?.categories.map((item) => (
            <option key={item.category_id} value={item.category_id}>
              {item.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          variant="plain"
          aria-label="Lọc thương hiệu"
          value={brandId}
          onChange={(event) => {
            setBrandId(event.target.value);
            setPage(1);
          }}
          className="border border-[#D9DDD6] bg-white px-3 py-2 text-sm"
        >
          <option value="">Tất cả thương hiệu</option>
          {catalogMeta?.brands.map((item) => (
            <option key={item.brand_id} value={item.brand_id}>
              {item.name}
            </option>
          ))}
        </NativeSelect>
        <Input
          variant="plain"
          aria-label="Lọc theo mã sản phẩm cha"
          type="number"
          min="1"
          step="1"
          placeholder="Mã sản phẩm cha"
          value={parentFilterInput}
          onChange={(event) => setParentFilterInput(event.target.value)}
          className="w-36 border border-[#D9DDD6] px-3 py-2 text-sm"
        />
        <NativeSelect
          variant="plain"
          aria-label="Kích thước trang"
          value={String(pageSize)}
          onChange={(event) => {
            setPageSize(Number(event.target.value));
            setPage(1);
          }}
          className="border border-[#D9DDD6] bg-white px-3 py-2 text-sm"
        >
          <option value="10">10 / trang</option>
          <option value="20">20 / trang</option>
          <option value="50">50 / trang</option>
        </NativeSelect>
        <Button variant="secondary" type="submit">
          Tìm kiếm
        </Button>
      </form>

      <QueryFeedback
        loading={list.loading}
        error={
          list.error ? getApiErrorMessage(list.error, 'Không thể tải danh sách sản phẩm.') : null
        }
        onRetry={list.reload}
      />
      {!list.loading && !list.error && products.length === 0 && (
        <p className="admin-state">Không có sản phẩm phù hợp.</p>
      )}
      {products.length > 0 && (
        <AdminProductTable
          products={products}
          meta={catalogMeta}
          onOpen={(id) => openProduct(id)}
          onEdit={(id) => openProduct(id, true)}
        />
      )}
      <PaginationControls meta={pagination} loading={list.loading} onPage={setPage} />
      {lastCreatedId !== null && (
        <div className="flex items-center gap-3 border border-[#C8DDCC] bg-[#EEF6EE] p-3 text-sm">
          <span>Sản phẩm #{lastCreatedId} đã được tạo.</span>
          <Button
            variant="secondary"
            type="button"
            onClick={() => openProduct(lastCreatedId, true)}
          >
            Mở chi tiết
          </Button>
        </div>
      )}
    </div>
  );
};

import { Label } from '../../../shared/ui/label';
import { NativeSelect } from '../../../shared/ui/native-select';
import { Button } from '../../../shared/ui/button';
import { Input } from '../../../shared/ui/input';
import { ProductSummaryCard } from './ProductSummaryCard';
import React from 'react';
import type { CatalogMetaDto, CatalogProductView } from '../types';
import type { PaginationMeta } from '../../../types/api';
import { buildCategoryTree, getCategoryAncestors, type CategoryNode } from '../model/categoryTree';

interface FilterOption {
  value: string;
  label: string;
}

const FilterSelect: React.FC<{
  label: string;
  value: string | number;
  options: FilterOption[];
  disabled: boolean;
  onChange: (value: string) => void;
}> = ({ label, value, options, disabled, onChange }) => (
  <Label className="block">
    <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider">{label}</span>
    <NativeSelect
      variant="plain"
      aria-label={label}
      disabled={disabled}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="w-full border border-[#D9DDD6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B2419] disabled:opacity-50"
    >
      <option value="">Tất cả</option>
      {options.map((option) => (
        <option key={label + '-' + option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </NativeSelect>
  </Label>
);

export const CatalogFiltersPanel: React.FC<{
  meta: CatalogMetaDto | null;
  metaLoading: boolean;
  activeFilterCount: number;
  categoryId: number | undefined;
  brandId: number | undefined;
  minPriceInput: string;
  maxPriceInput: string;
  onCategoryChange: (value: number | undefined) => void;
  onBrandChange: (value: number | undefined) => void;
  onMinPriceInputChange: (value: string) => void;
  onMaxPriceInputChange: (value: string) => void;
  onApplyPriceRange: () => void;
  onClear: () => void;
  priceErrorId?: string;
  priceInvalid?: boolean;
  categoryLocked?: boolean;
  hideActions?: boolean;
}> = ({
  meta,
  metaLoading,
  activeFilterCount,
  categoryId,
  brandId,
  minPriceInput,
  maxPriceInput,
  onCategoryChange,
  onBrandChange,
  onMinPriceInputChange,
  onMaxPriceInputChange,
  onApplyPriceRange,
  onClear,
  priceErrorId,
  priceInvalid,
  categoryLocked,
  hideActions,
}) => (
  <section aria-label="Lọc sản phẩm" className="w-full border border-[#E8E9E3] bg-[#FFFDF5] p-5">
    <div className="flex items-center justify-between border-b border-[#E8E9E3] pb-3">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#687069]">
          Lựa chọn của bạn
        </p>
        <h2 className="font-serif text-xl">
          Bộ lọc{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ''}
        </h2>
      </div>
      <Button variant="secondary" type="button" onClick={onClear}>
        Đặt lại
      </Button>
    </div>

    <div className="space-y-5 pt-5">
      {!categoryLocked && (
        <FilterSelect
          label="Danh mục"
          value={categoryId ?? ''}
          disabled={metaLoading}
          onChange={(value) => onCategoryChange(value ? Number(value) : undefined)}
          options={buildCategoryTree(meta?.categories ?? []).flatMap(function options(
            node: CategoryNode,
          ): FilterOption[] {
            return [
              {
                value: String(node.category_id),
                label: [
                  ...getCategoryAncestors(meta?.categories ?? [], node.category_id).map(
                    (parent) => parent.name,
                  ),
                  node.name,
                ].join(' / '),
              },
              ...node.children.flatMap(options),
            ];
          })}
        />
      )}

      <FilterSelect
        label="Thương hiệu"
        value={brandId ?? ''}
        disabled={metaLoading}
        onChange={(value) => onBrandChange(value ? Number(value) : undefined)}
        options={(meta?.brands ?? []).map((item) => ({
          value: String(item.brand_id),
          label: item.name,
        }))}
      />

      <div className="border-t border-[#E8E9E3] pt-4">
        <p className="mb-2 text-sm font-semibold">Khoảng giá cơ bản (đ)</p>
        <div className="grid grid-cols-2 gap-2">
          <Input
            variant="plain"
            inputMode="numeric"
            value={minPriceInput}
            onChange={(event) => onMinPriceInputChange(event.target.value)}
            aria-label="Giá từ"
            aria-describedby={priceErrorId}
            aria-invalid={priceInvalid}
            placeholder="Từ"
            className="min-w-0 border border-[#D9DDD6] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B2419]"
          />
          <Input
            variant="plain"
            inputMode="numeric"
            value={maxPriceInput}
            onChange={(event) => onMaxPriceInputChange(event.target.value)}
            aria-label="Giá đến"
            aria-describedby={priceErrorId}
            aria-invalid={priceInvalid}
            placeholder="Đến"
            className="min-w-0 border border-[#D9DDD6] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B2419]"
          />
        </div>
        {!hideActions && (
          <Button
            variant="secondary"
            type="button"
            onClick={onApplyPriceRange}
            className="mt-2 w-full"
          >
            Áp dụng bộ lọc
          </Button>
        )}
      </div>
    </div>
  </section>
);

export const CatalogProductGrid: React.FC<{
  products: readonly CatalogProductView[];
  loading: boolean;
  error: string | null;
  gridClass: string;
  pagination: PaginationMeta | null;
  page: number;
  totalPages: number;
  onOpenProduct: (productId: string) => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onClear?: () => void;
  emptyMessage?: string;
}> = ({
  products,
  loading,
  error,
  gridClass,
  pagination,
  page,
  totalPages,
  onOpenProduct,
  onPageChange,
  onRetry,
  onClear,
  emptyMessage = 'Không có sản phẩm phù hợp với bộ lọc hiện tại.',
}) => (
  <section aria-label="Kết quả sản phẩm" aria-busy={loading} className="min-w-0 flex-1">
    {loading && (
      <div role="status" className="py-24 text-center text-sm text-[#687069]">
        Đang tải sản phẩm...
      </div>
    )}
    {!loading && error && (
      <div role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}
        <Button variant="secondary" type="button" onClick={onRetry} className="mt-2">
          Thử lại
        </Button>
      </div>
    )}
    {!loading && !error && products.length === 0 && (
      <div className="border border-[#E8E9E3] bg-[#FFFDF5] py-20 text-center text-sm text-[#687069]">
        <p>{emptyMessage}</p>
        {onClear && (
          <Button variant="secondary" type="button" onClick={onClear} className="mt-4">
            Xóa tất cả bộ lọc
          </Button>
        )}
      </div>
    )}

    {!loading && !error && products.length > 0 && (
      <>
        <div className={'grid gap-x-4 gap-y-8 ' + gridClass}>
          {products.map((product) => (
            <ProductSummaryCard key={product.id} product={product} onOpenProduct={onOpenProduct} />
          ))}
        </div>

        {pagination && totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-3 border-t border-[#E8E9E3] pt-8 text-sm">
            <Button
              variant="secondary"
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => onPageChange(Math.max(1, page - 1))}
            >
              Trang trước
            </Button>
            <span className="px-2 font-semibold">
              {page} / {totalPages}
            </span>
            <Button
              variant="secondary"
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => onPageChange(page + 1)}
            >
              Trang sau
            </Button>
          </div>
        )}
      </>
    )}
  </section>
);

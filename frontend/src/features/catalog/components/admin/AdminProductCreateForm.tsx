import { useAdminProductCreate } from '@/features/catalog/hooks/useAdminProductCreate';
import { lazy, Suspense, useCallback, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { adminProductDetailPath } from '../../../../shared/navigation/paths';
import { FormField } from '../../../../shared/components/FormField';
import { QueryFeedback } from '../../../../shared/components/QueryFeedback';
import { useRemoteQuery } from '../../../../shared/hooks/useRemoteQuery';
import { Button } from '../../../../shared/ui/button';
import { Checkbox } from '../../../../shared/ui/checkbox';
import { Input } from '../../../../shared/ui/input';
import { Label } from '../../../../shared/ui/label';
import { NativeSelect } from '../../../../shared/ui/native-select';
import { useActiveSuppliers } from '../../../inventory/hooks/useActiveSuppliers';
import { ActiveSupplierPicker } from '../../../inventory/components/ActiveSupplierPicker';
import { adminProductService } from '../../api/adminProductApi';
import {
  productCreateControlId,
  productCreateSections as sections,
  type ProductCreateSection as Section,
} from '../../model/productCreateForm';
import type { AdminCatalogMetaDto, CatalogMetaDto, ProductStatus } from '../../types';
import { ImageFilePreview } from './ImageFilePreview';
import { ProductAttributeFields } from './ProductAttributeFields';
import { ProductParentPicker } from './ProductParentPicker';

const RichTextEditor = lazy(() => import('@/shared/components/RichTextEditor'));

const sectionId = (section: Section) => 'create-product-' + section;

function CreateSection({ section, children }: { section: Section; children: ReactNode }) {
  return (
    <section
      data-create-section={section}
      aria-labelledby={sectionId(section)}
      className="grid gap-5 border-t border-[#E2E5DE] py-6 xl:grid-cols-[11rem_minmax(0,1fr)]"
    >
      <h2 id={sectionId(section)} tabIndex={-1} className="font-serif text-xl font-bold">
        {sections[section]}
      </h2>
      <div className="min-w-0 space-y-3">{children}</div>
    </section>
  );
}

function CreateStockSupplier(props: Omit<Parameters<typeof ActiveSupplierPicker>[0], 'query'>) {
  const query = useActiveSuppliers();
  return <ActiveSupplierPicker {...props} query={query} />;
}

function CreateSkuLookup({ sku }: { sku: string }) {
  const query = useRemoteQuery(
    useCallback(() => adminProductService.getProducts({ q: sku }), [sku]),
  );
  const match = query.data?.data.find((product) => product.sku.toLowerCase() === sku.toLowerCase());
  return (
    <div className="mt-3">
      <QueryFeedback loading={query.loading} error={query.error} onRetry={query.reload} />
      {match && (
        <Button asChild variant="secondary">
          <Link to={adminProductDetailPath(match.product_id)}>Mở sản phẩm {match.sku}</Link>
        </Button>
      )}
      {query.data && !match && <p>Chưa tìm thấy sản phẩm có SKU {sku}.</p>}
    </div>
  );
}

const statuses: Record<ProductStatus, string> = {
  DRAFT: 'Bản nháp',
  ACTIVE: 'Đang hoạt động',
  INACTIVE: 'Ngừng hoạt động',
  ARCHIVED: 'Lưu trữ',
};

export function AdminProductCreateForm({
  catalogMeta,
  adminMeta,
  metaLoading,
  metaError,
  initialParentId,
  onReloadMeta,
  canReceiveStock,
  onClose,
  onOpen,
  showToast,
}: {
  catalogMeta: CatalogMetaDto | null;
  adminMeta: AdminCatalogMetaDto | null;
  metaLoading: boolean;
  metaError: string | null;
  initialParentId?: number | null;
  onReloadMeta: () => void;
  canReceiveStock: boolean;
  onClose: (savedId?: number) => void;
  onOpen: (id: number) => void;
  showToast: (message: string) => void;
}) {
  const {
    form,
    draft,
    setDraft,
    images,
    activeSection,
    setActiveSection,
    savedId,
    phase,
    setPhase,
    pendingId,
    errors,
    setErrors,
    showSkuLookup,
    setShowSkuLookup,
    error,
    setError,
    keep,
    setKeep,
    busy,
    locked,
    limits,
    fileError,
    updateImages,
    field,
    finish,
    close,
    submit,
  } = useAdminProductCreate({
    catalogMeta,
    adminMeta,
    initialParentId,
    canReceiveStock,
    onClose,
    showToast,
  });
  const describe = (key: string) => ({
    id: productCreateControlId(key),
    'aria-invalid': Boolean(errors[key]),
    'aria-describedby': errors[key] ? productCreateControlId(key) + '-error' : undefined,
  });
  const fieldError = (key: string) =>
    errors[key] ? (
      <span id={productCreateControlId(key) + '-error'} className="block text-xs text-red-700">
        {errors[key]}
      </span>
    ) : null;
  const textField = (
    key:
      'sku' | 'name' | 'slug' | 'sellingPrice' | 'costPrice' | 'stockQuantity' | 'receiptUnitCost',
    label: string,
    maxLength?: number,
    numeric = false,
  ) => (
    <FormField id={productCreateControlId(key)} label={label} error={errors[key]}>
      {(attributes) => (
        <Input
          className="w-full"
          variant="compact"
          {...attributes}
          value={form[key]}
          maxLength={maxLength}
          inputMode={numeric ? 'numeric' : undefined}
          type={key === 'sellingPrice' || key === 'costPrice' ? 'number' : 'text'}
          min={key === 'sellingPrice' || key === 'costPrice' ? 0 : undefined}
          step={key === 'sellingPrice' || key === 'costPrice' ? 1 : undefined}
          required={key === 'sku' || key === 'sellingPrice'}
          onChange={(event) => field(key, event.target.value)}
        />
      )}
    </FormField>
  );

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-label="Tạo sản phẩm mới"
      className="product-create-form min-w-0 rounded-xl border border-[#E2E5DE] bg-white px-4 sm:px-6"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-bold">Thông tin sản phẩm mới</h1>
          {savedId !== null && <p role="status">Sản phẩm #{savedId} đã được tạo.</p>}
        </div>
        <Button variant="secondary" type="button" disabled={busy} onClick={close}>
          {pendingId !== null ? 'Đóng form (sản phẩm đã lưu)' : 'Đóng form'}
        </Button>
      </header>
      <nav aria-label="Các phần tạo sản phẩm" className="product-create-nav">
        {(Object.keys(sections) as Section[]).map((section) => (
          <a
            key={section}
            href={'#' + sectionId(section)}
            aria-current={activeSection === section ? 'location' : undefined}
            onClick={(event) => {
              event.preventDefault();
              setActiveSection(section);
              const heading = document.getElementById(sectionId(section));
              heading?.scrollIntoView({ block: 'start' });
              heading?.focus({ preventScroll: true });
            }}
          >
            {sections[section]}
          </a>
        ))}
      </nav>
      {error && (
        <p
          role="alert"
          className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      {Object.keys(errors).length > 0 && (
        <p role="alert" className="text-sm text-red-700">
          Kiểm tra các trường được đánh dấu. Dữ liệu đã nhập được giữ nguyên.
        </p>
      )}
      {phase === 'create_unconfirmed' && (
        <div
          role="alert"
          className="space-y-2 rounded border border-amber-300 bg-amber-50 p-3 text-sm"
        >
          <p>
            Chưa xác nhận được kết quả tạo sản phẩm. Kiểm tra SKU <strong>{form.sku}</strong> trước
            khi thử lại. Đóng form không xóa dữ liệu đã được lưu.
          </p>
          <Button variant="secondary" type="button" onClick={() => setShowSkuLookup(true)}>
            Kiểm tra sản phẩm theo SKU
          </Button>{' '}
          <Button
            variant="secondary"
            type="button"

            onClick={() => {
              setPhase('idle');
              setShowSkuLookup(false);
              setError(null);
            }}
          >
            Tôi đã kiểm tra, cho phép thử lại
          </Button>
          {showSkuLookup && <CreateSkuLookup sku={form.sku.trim()} />}
        </div>
      )}
      <fieldset disabled={locked} className="min-w-0">
        <CreateSection section="basics">
          <div className="grid gap-3 sm:grid-cols-2">
            {textField('sku', 'SKU *', 100)}
            {textField('name', 'Tên sản phẩm', 255)}
            {textField('slug', 'Đường dẫn', 200)}
          </div>
          <Suspense
            fallback={
              <p role="status" className="text-sm">
                Đang tải trình soạn thảo…
              </p>
            }
          >
            <RichTextEditor
              label="Mô tả"
              value={form.description}
              onChange={(value) => field('description', value)}
              disabled={locked}
            />
          </Suspense>
        </CreateSection>
        <CreateSection section="relationships">
          <ProductParentPicker
            value={form.parentProductId}
            onChange={(value) => field('parentProductId', value)}
            disabled={locked}
            error={errors.parentProductId}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Label className="block space-y-1 text-sm">
              <span>Danh mục</span>
              <NativeSelect
                variant="plain"
                {...describe('categoryId')}
                aria-label="Danh mục sản phẩm"
                disabled={metaLoading || !catalogMeta}
                value={form.categoryId}
                onChange={(event) => field('categoryId', event.target.value)}
                className="w-full border bg-white px-3 py-2"
              >
                <option value="">Không chọn danh mục</option>
                {form.categoryId &&
                  !catalogMeta?.categories.some(
                    (row) => String(row.category_id) === form.categoryId && row.status === 'ACTIVE',
                  ) && <option value={form.categoryId}>Danh mục đã chọn không còn khả dụng</option>}
                {catalogMeta?.categories
                  .filter((row) => row.status === 'ACTIVE')
                  .map((row) => (
                    <option key={row.category_id} value={row.category_id}>
                      {row.name}
                    </option>
                  ))}
              </NativeSelect>
              {fieldError('categoryId')}
            </Label>
            <Label className="block space-y-1 text-sm">
              <span>Thương hiệu</span>
              <NativeSelect
                variant="plain"
                {...describe('brandId')}
                aria-label="Thương hiệu sản phẩm"
                disabled={metaLoading || !catalogMeta}
                value={form.brandId}
                onChange={(event) => field('brandId', event.target.value)}
                className="w-full border bg-white px-3 py-2"
              >
                <option value="">Không chọn thương hiệu</option>
                {form.brandId &&
                  !catalogMeta?.brands.some(
                    (row) => String(row.brand_id) === form.brandId && row.status === 'ACTIVE',
                  ) && <option value={form.brandId}>Thương hiệu đã chọn không còn khả dụng</option>}
                {catalogMeta?.brands
                  .filter((row) => row.status === 'ACTIVE')
                  .map((row) => (
                    <option key={row.brand_id} value={row.brand_id}>
                      {row.name}
                    </option>
                  ))}
              </NativeSelect>
              {fieldError('brandId')}
            </Label>
          </div>
        </CreateSection>
      </fieldset>
      <CreateSection section="gallery">
        <Label className="block text-sm">
          <span>Thêm ảnh JPEG, PNG hoặc WebP</span>
          <Input
            variant="plain"
            id={productCreateControlId('images')}
            aria-label="Chọn ảnh sản phẩm mới"
            aria-invalid={Boolean(errors.images || fileError)}
            aria-describedby={
              errors.images || fileError ? productCreateControlId('images') + '-error' : undefined
            }
            type="file"
            multiple
            accept={(limits?.content_types ?? ['image/jpeg', 'image/png', 'image/webp']).join(',')}
            disabled={busy || phase === 'create_unconfirmed'}
            onChange={(event) => {
              const selected = Array.from(event.target.files ?? []);
              updateImages((current) => [...current, ...selected]);
              event.target.value = '';
            }}
            className="mt-2 block max-w-full text-xs"
          />
        </Label>
        {limits && (
          <p className="text-xs text-[#606863]">
            Tối đa {limits.max_files} ảnh/lần,{' '}
            {(limits.max_file_bytes / 1024 / 1024).toLocaleString('vi-VN')} MB/ảnh. Ảnh đầu tiên là
            ảnh chính khi tạo mới.
          </p>
        )}
        {(errors.images || fileError) && (
          <p
            id={productCreateControlId('images') + '-error'}
            role="alert"
            className="text-sm text-red-700"
          >
            {fileError ?? errors.images}
          </p>
        )}
        <ImageFilePreview
          files={images}
          disabled={busy || phase === 'create_unconfirmed'}
          onChange={updateImages}
          primaryFirst
        />
        {images.length > 0 && (
          <Button
            variant="secondary"
            type="button"
            disabled={busy || phase === 'create_unconfirmed'}
            onClick={() => updateImages([])}
          >
            Bỏ tất cả ảnh
          </Button>
        )}
      </CreateSection>
      <fieldset disabled={locked} className="min-w-0">
        <CreateSection section="pricing">
          <div className="grid gap-3 sm:grid-cols-2">
            {textField('sellingPrice', 'Giá bán (VND) *', undefined, true)}
            {textField('costPrice', 'Giá vốn (VND, tùy chọn)', undefined, true)}
          </div>
          {canReceiveStock ? (
            <div className="space-y-3 rounded-lg border border-[#E2E5DE] p-3">
              {textField('stockQuantity', 'Số lượng tồn đầu kỳ', undefined, true)}
              <p className="text-xs text-[#606863]">
                Bỏ trống hoặc nhập 0 nếu chưa có hàng. Lưu nháp sẽ chờ xác nhận ở màn Phiếu nhập.
              </p>
              {Number(form.stockQuantity) > 0 && (
                <div className="grid items-start gap-4 sm:grid-cols-2">
                  <CreateStockSupplier
                    id={productCreateControlId('supplierId')}
                    value={form.supplierId}
                    onChange={(value) => field('supplierId', value)}
                    error={errors.supplierId}
                    disabled={locked}
                  />
                  {textField('receiptUnitCost', 'Đơn giá nhập (VND)', undefined, true)}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#606863]">Cần quyền xem và ghi kho để nhập tồn đầu kỳ.</p>
          )}
        </CreateSection>
        <CreateSection section="attributes">
          {metaLoading && (
            <p role="status" className="text-sm">
              Đang tải thuộc tính và danh mục. Bạn vẫn có thể nhập thông tin cơ bản.
            </p>
          )}
          {metaError && (
            <p className="text-sm text-amber-800">
              Chưa tải lại được thuộc tính và danh mục. Lựa chọn đã nhập vẫn được giữ. Nháp không có
              thuộc tính, danh mục hoặc thương hiệu vẫn có thể lưu.
            </p>
          )}
          <Button
            variant="secondary"
            id={productCreateControlId('attributes')}
            type="button"
            disabled={metaLoading}

            onClick={onReloadMeta}
          >
            Tải lại thuộc tính và danh mục
          </Button>
          {fieldError('attributes')}
          <ProductAttributeFields
            attributes={adminMeta?.attributes ?? []}
            draft={draft}
            status={form.status}
            disabled={metaLoading || !adminMeta}
            errors={errors}
            onChange={(id, value) => {
              setDraft((current) => ({ ...current, [id]: value }));
              setErrors((current) => {
                const next = { ...current };
                delete next['attribute:' + id];
                return next;
              });
            }}
          />
          {Object.entries(draft)
            .filter(
              ([id, value]) => value && !adminMeta?.attributes.some((a) => String(a.id) === id),
            )
            .map(([id, value]) => (
              <p key={id} className="text-sm text-amber-800">
                Thuộc tính #{id}: lựa chọn #{value} chưa được tải.{' '}
                <Button
                  variant="secondary"
                  type="button"

                  onClick={() => setDraft((current) => ({ ...current, [id]: '' }))}
                >
                  Bỏ lựa chọn #{id}
                </Button>
              </p>
            ))}
        </CreateSection>
      </fieldset>
      {pendingId !== null && (
        <div
          role="status"
          className="space-y-2 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
        >
          <p>Sản phẩm #{pendingId} đã được tạo và tồn tại trong hệ thống.</p>
          <p>
            {phase === 'uploading'
              ? 'Đang tải ảnh...'
              : 'Chỉ còn bước tải ảnh. Nếu mất kết nối, hãy mở sản phẩm để kiểm tra gallery trước khi thử lại. Đóng form không xóa sản phẩm.'}
          </p>
        </div>
      )}
      {pendingId === null && (
        <div className="space-y-2 border-t border-[#E2E5DE] py-4 text-xs">
          <p>
            Khi “Lưu và tạo tiếp”, chỉ giữ những trường bạn chọn dưới đây. SKU, giá, thuộc tính và
            ảnh và tồn đầu kỳ được nhập mới. Trạng thái trở về bản nháp.
          </p>
          <Label className="block space-y-1 text-sm">
            <span className="block text-xs font-semibold">Trạng thái khi lưu và tạo tiếp</span>
            <NativeSelect
              variant="plain"
              disabled={locked}
              aria-label="Trạng thái khi lưu và tạo tiếp"
              value={form.status}
              onChange={(event) => {
                const status = Object.keys(statuses).find((key) => key === event.target.value);
                if (
                  status === 'DRAFT' ||
                  status === 'ACTIVE' ||
                  status === 'INACTIVE' ||
                  status === 'ARCHIVED'
                )
                  field('status', status);
              }}
              className="w-full border border-[#D9DDD6] bg-white px-3 py-2"
            >
              {Object.entries(statuses).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </Label>
          <div className="flex flex-wrap gap-4">
            {(['categoryId', 'brandId', 'parentProductId'] as const).map((key) => (
              <Label key={key} className="flex items-center gap-2">
                <Checkbox
                  disabled={busy || phase === 'create_unconfirmed'}
                  checked={keep[key]}
                  onChange={(event) =>
                    setKeep((current) => ({ ...current, [key]: event.target.checked }))
                  }
                />
                {
                  {
                    categoryId: 'Giữ danh mục',
                    brandId: 'Giữ thương hiệu',
                    parentProductId: 'Giữ sản phẩm cha',
                  }[key]
                }
              </Label>
            ))}
          </div>
        </div>
      )}
      <div className="product-create-actions">
        {pendingId !== null || busy ? (
          <Button variant="default" type="submit" disabled={busy || !images.length}>
            {phase === 'creating'
              ? 'Đang tạo sản phẩm...'
              : phase === 'uploading'
                ? 'Đang tải ảnh...'
                : 'Thử tải ảnh lại'}
          </Button>
        ) : (
          <>
            <Button variant="secondary" type="submit" value="draft" disabled={locked}>
              Lưu nháp
            </Button>
            <Button variant="default" type="submit" value="activate" disabled={locked}>
              Tạo và kích hoạt
            </Button>
            {form.status !== 'DRAFT' && form.status !== 'ACTIVE' && (
              <Button variant="secondary" type="submit" disabled={locked}>
                Tạo sản phẩm
              </Button>
            )}
            <Button variant="secondary" type="submit" value="continue" disabled={locked}>
              Lưu và tạo tiếp
            </Button>
          </>
        )}
        <Button variant="secondary" type="button" disabled={busy} onClick={close}>
          {pendingId !== null ? 'Hoàn tất, không tải thêm ảnh' : 'Hủy'}
        </Button>
        {pendingId !== null && (
          <Button
            variant="secondary"
            type="button"
            disabled={busy}

            onClick={() => {
              const id = pendingId;
              finish(id, true);
              onOpen(id);
            }}
          >
            Mở sản phẩm đã tạo
          </Button>
        )}
      </div>
    </form>
  );
}

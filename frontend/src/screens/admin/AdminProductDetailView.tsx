import { useAdminProductDetail } from '@/features/catalog/hooks/useAdminProductDetail';
import React from 'react';
import {
  AdminProductGallerySection,
  AdminProductInfoSection,
} from '../../features/catalog/components/AdminProductDetailSections';
import { AdminProductRelationsSection } from '../../features/catalog/components/AdminProductRelationsSection';
import { ProductAttributeFields } from '../../features/catalog/components/ProductAttributeFields';
import { ProductStatusBadge } from '../../features/catalog/components/ProductStatusBadge';
import type { ProductStatus } from '../../features/catalog/types';
import { Button } from '../../shared/ui/button';
import { Input } from '../../shared/ui/input';
import { Label } from '../../shared/ui/label';
import { NativeSelect } from '../../shared/ui/native-select';
import { Textarea } from '../../shared/ui/textarea';

interface Props {
  productId: number;
  onNavigateTab: (tab: string, breadcrumb: string) => void;
  showToast: (message: string) => void;
  canWrite: boolean;
  startEditing?: boolean;
  onCreateChild?: (id: number) => void;
}

export const AdminProductDetailView: React.FC<Props> = ({
  productId,
  onNavigateTab,
  showToast,
  canWrite,
  startEditing = false,
  onCreateChild,
}) => {
  const {
    validId,
    product,
    catalogMeta,
    adminMeta,
    loading,
    setRevision,
    busy,
    error,
    metaError,
    editing,
    setEditing,
    name,
    setName,
    sku,
    setSku,
    slug,
    setSlug,
    description,
    setDescription,
    categoryId,
    setCategoryId,
    brandId,
    setBrandId,
    parentProductId,
    setParentProductId,
    sellingPrice,
    setSellingPrice,
    costPrice,
    setCostPrice,
    status,
    setStatus,
    attributeDraft,
    setAttributeDraft,
    imageFiles,
    setImageFiles,
    canDiscard,
    orderedImages,
    saveProduct,
    cancelProductEdit,
    uploadImages,
    moveImage,
    deleteImage,
    deleteProduct,
  } = useAdminProductDetail({ productId, onNavigateTab, showToast, canWrite, startEditing });
  if (!validId)
    return (
      <div className="admin-state" role="alert">
        Mã sản phẩm không hợp lệ.
      </div>
    );

  if (loading) {
    return (
      <div role="status" className="admin-state">
        Đang tải chi tiết sản phẩm...
      </div>
    );
  }
  if (!product) {
    return (
      <div className="admin-state" role="alert">
        <p>{error ?? 'Không tìm thấy sản phẩm.'}</p>
        <Button variant="secondary" type="button" onClick={() => setRevision((value) => value + 1)}>
          Thử lại
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Button
            variant="secondary"
            type="button"
            onClick={() => onNavigateTab('products', 'Sản phẩm')}
          >
            ← Danh sách Product
          </Button>
          <h1 className="mt-2 font-serif text-2xl font-bold">{product.name ?? product.sku}</h1>
          <p className="mt-1 font-mono text-xs text-[#606863]">
            Sản phẩm #{product.product_id} · {product.sku}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ProductStatusBadge status={product.status} />
          {canWrite && !editing && product.parent_product_id === null && onCreateChild && (
            <Button
              variant="secondary"
              type="button"
              disabled={busy}
              onClick={() => {
                if (canDiscard()) onCreateChild(product.product_id);
              }}
            >
              Tạo sản phẩm con
            </Button>
          )}
          {canWrite && !editing && (
            <Button
              variant="secondary"
              type="button"
              disabled={busy || !catalogMeta || !adminMeta}
              onClick={() => setEditing(true)}
              className="disabled:opacity-40"
            >
              Chỉnh sửa
            </Button>
          )}
          {canWrite && !editing && (
            <Button
              variant="destructive"
              type="button"
              disabled={busy}
              onClick={() => void deleteProduct()}
            >
              Xóa sản phẩm
            </Button>
          )}
        </div>
      </header>
      {error && (
        <div role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {metaError && (
        <div
          role="alert"
          className="border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
        >
          {metaError} Bạn vẫn có thể xem chi tiết; hãy tải lại dữ liệu trước khi chỉnh sửa.
        </div>
      )}

      {editing && canWrite ? (
        <section className="rounded-lg border border-[#E2E5DE] bg-white p-5">
          <h2 className="font-serif text-xl font-bold">Chỉnh sửa sản phẩm</h2>
          <fieldset disabled={busy} className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Label className="block space-y-1">
                <span className="text-xs font-semibold">SKU</span>
                <Input
                  className="w-full"
                  variant="compact"
                  required
                  maxLength={100}
                  value={sku}
                  onChange={(event) => setSku(event.target.value)}
                />
              </Label>
              <Label className="block space-y-1">
                <span className="text-xs font-semibold">Tên sản phẩm</span>
                <Input
                  className="w-full"
                  variant="compact"
                  maxLength={255}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </Label>
              <Label className="block space-y-1">
                <span className="text-xs font-semibold">Đường dẫn</span>
                <Input
                  className="w-full"
                  variant="compact"
                  maxLength={200}
                  value={slug}
                  onChange={(event) => setSlug(event.target.value)}
                />
              </Label>
              <Label className="block space-y-1">
                <span className="text-xs font-semibold">Mã sản phẩm cha</span>
                <Input
                  className="w-full"
                  variant="compact"
                  type="number"
                  min="1"
                  step="1"
                  value={parentProductId}
                  onChange={(event) => setParentProductId(event.target.value)}
                />
                <span className="block text-xs text-[#606863]">
                  Để trống nếu là sản phẩm độc lập.
                </span>
              </Label>
              <Label className="block space-y-1">
                <span className="text-xs font-semibold">Danh mục</span>
                <NativeSelect
                  variant="compact"
                  aria-label="Danh mục sản phẩm"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className="w-full bg-white"
                >
                  <option value="">Không chọn danh mục</option>
                  {catalogMeta?.categories
                    .filter(
                      (item) =>
                        item.status === 'ACTIVE' || item.category_id === product.category_id,
                    )
                    .map((item) => (
                      <option key={item.category_id} value={item.category_id}>
                        {item.name}
                      </option>
                    ))}
                </NativeSelect>
              </Label>
              <Label className="block space-y-1">
                <span className="text-xs font-semibold">Thương hiệu</span>
                <NativeSelect
                  variant="compact"
                  aria-label="Thương hiệu sản phẩm"
                  value={brandId}
                  onChange={(event) => setBrandId(event.target.value)}
                  className="w-full bg-white"
                >
                  <option value="">Không chọn thương hiệu</option>
                  {catalogMeta?.brands
                    .filter(
                      (item) => item.status === 'ACTIVE' || item.brand_id === product.brand_id,
                    )
                    .map((item) => (
                      <option key={item.brand_id} value={item.brand_id}>
                        {item.name}
                      </option>
                    ))}
                </NativeSelect>
              </Label>
              <Label className="block space-y-1">
                <span className="text-xs font-semibold">Giá bán (VND)</span>
                <Input
                  className="w-full"
                  variant="compact"
                  required
                  aria-label="Giá bán (VND)"
                  type="number"
                  min="0"
                  step="1"
                  value={sellingPrice}
                  onChange={(event) => setSellingPrice(event.target.value)}
                />
              </Label>
              <Label className="block space-y-1">
                <span className="text-xs font-semibold">Giá vốn (VND, tùy chọn)</span>
                <Input
                  className="w-full"
                  variant="compact"
                  type="number"
                  min="0"
                  step="1"
                  value={costPrice}
                  onChange={(event) => setCostPrice(event.target.value)}
                />
              </Label>
              <Label className="block space-y-1">
                <span className="text-xs font-semibold">Trạng thái sản phẩm</span>
                <NativeSelect
                  variant="compact"
                  aria-label="Trạng thái sản phẩm"
                  value={status}
                  onChange={(event) => setStatus(event.target.value as ProductStatus)}
                  className="w-full bg-white"
                >
                  <option value="DRAFT">Bản nháp</option>
                  <option value="ACTIVE">Đang bán</option>
                  <option value="INACTIVE">Ngừng bán</option>
                  <option value="ARCHIVED">Đã lưu trữ</option>
                </NativeSelect>
              </Label>
            </div>
            <Label className="block space-y-1">
              <span className="text-xs font-semibold">Mô tả</span>
              <Textarea
                className="w-full"
                variant="compact"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </Label>
            <div className="space-y-3 border-t border-[#E2E5DE] pt-4">
              <h3 className="font-semibold">Thuộc tính sản phẩm</h3>
              <ProductAttributeFields
                attributes={adminMeta?.attributes ?? []}
                draft={attributeDraft}
                status={status}
                disabled={busy}
                onChange={(attributeId, value) =>
                  setAttributeDraft((current) => ({ ...current, [String(attributeId)]: value }))
                }
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="default"
                type="button"
                disabled={busy}
                onClick={() => void saveProduct()}
                className="disabled:opacity-40"
              >
                {busy ? 'Đang lưu...' : 'Lưu'}
              </Button>
              <Button variant="secondary" type="button" disabled={busy} onClick={cancelProductEdit}>
                Hủy
              </Button>
            </div>
          </fieldset>
        </section>
      ) : (
        <AdminProductInfoSection
          product={product}
          editing={false}
          busy={busy}
          canWrite={false}
          name={name}
          sku={sku}
          slug={slug}
          description={description}
          sellingPrice={sellingPrice}
          costPrice={costPrice}
          status={status}
          onEditingChange={setEditing}
          onNameChange={setName}
          onSkuChange={setSku}
          onSlugChange={setSlug}
          onDescriptionChange={setDescription}
          onSellingPriceChange={setSellingPrice}
          onCostPriceChange={setCostPrice}
          onStatusChange={setStatus}
          onSave={() => void saveProduct()}
          onCancel={cancelProductEdit}
        />
      )}
      <AdminProductRelationsSection product={product} />
      <AdminProductGallerySection
        productName={product.name ?? product.sku}
        images={orderedImages}
        imageFiles={imageFiles}
        busy={busy || editing}
        canWrite={canWrite && !editing}
        onFilesChange={setImageFiles}
        onUpload={() => void uploadImages()}
        onMove={(imageId, direction) => void moveImage(imageId, direction)}
        onDelete={(imageId) => void deleteImage(imageId)}
      />
    </div>
  );
};

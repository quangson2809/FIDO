import { adminCatalogMetaService } from '@/features/catalog/api/adminCatalogMetaService';
import { adminProductService } from '@/features/catalog/api/adminService';
import { catalogService } from '@/features/catalog/api/service';
import {
  attributeDraftFromValues,
  buildProductAttributeValueIds,
  preserveUnmanagedProductAttributeValueIds,
  productAttributeValuesToIds,
  sameProductAttributeValueIds,
  type ProductAttributeDraft,
} from '@/features/catalog/model/productAttributeForm';
import { validateProductImageFiles } from '@/features/catalog/model/productCreateForm';
import {
  buildMovedImageOrder,
  sortProductImages,
} from '@/features/catalog/model/productImageOrder';
import type {
  AdminCatalogMetaDto,
  AdminProductDetailDto,
  CatalogMetaDto,
  ProductPatchInput,
  ProductStatus,
} from '@/features/catalog/types';
import { getApiErrorMessage } from '@/services/http/apiError';
import { useDirtyForm } from '@/shared/admin/dirtyFormContext';
import { useCallback, useEffect, useMemo, useState } from 'react';
interface Props {
  productId: number;
  onNavigateTab: (tab: string, breadcrumb: string) => void;
  showToast: (message: string) => void;
  canWrite: boolean;
  startEditing?: boolean;
  onCreateChild?: (id: number) => void;
}

const nullableText = (value: string): string | null => value.trim() || null;

const optionalId = (value: string): number | null | undefined => {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
};

export function useAdminProductDetail({
  productId,
  onNavigateTab,
  showToast,
  canWrite,
  startEditing = false,
}: Props) {
  const validId = Number.isInteger(productId) && productId > 0;
  const [product, setProduct] = useState<AdminProductDetailDto | null>(null);
  const [catalogMeta, setCatalogMeta] = useState<CatalogMetaDto | null>(null);
  const [adminMeta, setAdminMeta] = useState<AdminCatalogMetaDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [editing, setEditing] = useState(startEditing);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [parentProductId, setParentProductId] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [status, setStatus] = useState<ProductStatus>('DRAFT');
  const [attributeDraft, setAttributeDraft] = useState<ProductAttributeDraft>({});
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const infoDirty = Boolean(
    product &&
    editing &&
    (name !== (product.name ?? '') ||
      sku !== product.sku ||
      slug !== (product.slug ?? '') ||
      description !== (product.description ?? '') ||
      categoryId !== (product.category_id === null ? '' : String(product.category_id)) ||
      brandId !== (product.brand_id === null ? '' : String(product.brand_id)) ||
      parentProductId !==
        (product.parent_product_id === null ? '' : String(product.parent_product_id)) ||
      sellingPrice !== String(product.selling_price) ||
      costPrice !== (product.cost_price === null ? '' : String(product.cost_price)) ||
      status !== product.status ||
      !sameProductAttributeValueIds(
        preserveUnmanagedProductAttributeValueIds(
          product.attribute_values,
          adminMeta?.attributes ?? [],
          buildProductAttributeValueIds(
            adminMeta?.attributes ?? [],
            attributeDraft,
            status,
            product.attribute_values,
          ).attributeValueIds,
        ),
        productAttributeValuesToIds(product.attribute_values),
      )),
  );
  const canDiscard = useDirtyForm(infoDirty || imageFiles.length > 0);

  const populateForm = useCallback(
    (detail: AdminProductDetailDto, attributes: AdminCatalogMetaDto | null) => {
      setName(detail.name ?? '');
      setSku(detail.sku);
      setSlug(detail.slug ?? '');
      setDescription(detail.description ?? '');
      setCategoryId(detail.category_id === null ? '' : String(detail.category_id));
      setBrandId(detail.brand_id === null ? '' : String(detail.brand_id));
      setParentProductId(detail.parent_product_id === null ? '' : String(detail.parent_product_id));
      setSellingPrice(String(detail.selling_price));
      setCostPrice(detail.cost_price === null ? '' : String(detail.cost_price));
      setStatus(detail.status);
      setAttributeDraft(
        attributeDraftFromValues(attributes?.attributes ?? [], detail.attribute_values),
      );
    },
    [],
  );

  useEffect(() => {
    if (!validId) return undefined;
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (active) setLoading(true);
        return Promise.allSettled([
          adminProductService.getProduct(productId),
          catalogService.getMeta(),
          adminCatalogMetaService.getMeta(),
        ]);
      })
      .then(([detailResult, catalogResult, adminResult]) => {
        if (!active) return;

        if (detailResult.status === 'fulfilled') {
          setProduct(detailResult.value);
          setError(null);
          const attributes = adminResult.status === 'fulfilled' ? adminResult.value : null;
          populateForm(detailResult.value, attributes);
        } else {
          setError(getApiErrorMessage(detailResult.reason, 'Không thể tải chi tiết sản phẩm.'));
        }

        const metadataIssues: string[] = [];
        if (catalogResult.status === 'fulfilled') {
          setCatalogMeta(catalogResult.value);
        } else {
          setCatalogMeta(null);
          metadataIssues.push(
            getApiErrorMessage(catalogResult.reason, 'Không thể tải danh mục và thương hiệu.'),
          );
        }

        if (adminResult.status === 'fulfilled') {
          setAdminMeta(adminResult.value);
        } else {
          setAdminMeta(null);
          metadataIssues.push(
            getApiErrorMessage(adminResult.reason, 'Không thể tải thuộc tính sản phẩm.'),
          );
        }
        setMetaError(metadataIssues.join(' '));
        if (metadataIssues.length > 0) setEditing(false);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId, validId, revision, populateForm]);

  const orderedImages = useMemo(() => sortProductImages(product?.images ?? []), [product]);

  const saveProduct = async () => {
    if (!canWrite || !product || busy) return;
    if (!catalogMeta || !adminMeta) {
      setError('Cần tải đầy đủ danh mục, thương hiệu và thuộc tính trước khi chỉnh sửa.');
      return;
    }

    const parent = optionalId(parentProductId);
    const category = optionalId(categoryId);
    const brand = optionalId(brandId);
    const price = Number(sellingPrice);
    const cost = costPrice.trim() ? Number(costPrice) : null;
    if (parent === undefined) {
      setError('Mã sản phẩm cha phải là số nguyên dương hoặc để trống.');
      return;
    }
    if (
      category === undefined ||
      (category !== null &&
        category !== product.category_id &&
        !catalogMeta.categories.some(
          (item) => item.category_id === category && item.status === 'ACTIVE',
        ))
    ) {
      setError('Danh mục không hợp lệ hoặc không còn ACTIVE.');
      return;
    }
    if (
      brand === undefined ||
      (brand !== null &&
        brand !== product.brand_id &&
        !catalogMeta.brands.some((item) => item.brand_id === brand && item.status === 'ACTIVE'))
    ) {
      setError('Thương hiệu không hợp lệ hoặc không còn ACTIVE.');
      return;
    }
    if (
      !sku.trim() ||
      sku.trim().length > 100 ||
      name.length > 255 ||
      slug.length > 200 ||
      !sellingPrice.trim() ||
      !Number.isSafeInteger(price) ||
      price < 0 ||
      (cost !== null && (!Number.isSafeInteger(cost) || cost < 0))
    ) {
      setError('Kiểm tra SKU, tên, slug và giá VND nguyên không âm.');
      return;
    }

    const attributesResult = buildProductAttributeValueIds(
      adminMeta.attributes,
      attributeDraft,
      status,
      product.attribute_values,
    );
    if (attributesResult.errors.length > 0) {
      setError(attributesResult.errors.join(' '));
      return;
    }

    const fullAttributeValues = preserveUnmanagedProductAttributeValueIds(
      product.attribute_values,
      adminMeta.attributes,
      attributesResult.attributeValueIds,
    );
    const patch: ProductPatchInput = {};
    if (sku.trim() !== product.sku) patch.sku = sku.trim();
    const nextName = nullableText(name);
    if (nextName !== product.name) patch.name = nextName;
    const nextSlug = nullableText(slug);
    if (nextSlug !== product.slug) patch.slug = nextSlug;
    const nextDescription = nullableText(description);
    if (nextDescription !== product.description) patch.description = nextDescription;
    if (category !== product.category_id) patch.category_id = category;
    if (brand !== product.brand_id) patch.brand_id = brand;
    if (parent !== product.parent_product_id) patch.parent_product_id = parent;
    if (price !== product.selling_price) patch.selling_price = price;
    if (cost !== product.cost_price) patch.cost_price = cost;
    if (status !== product.status) patch.status = status;
    if (
      !sameProductAttributeValueIds(
        fullAttributeValues,
        productAttributeValuesToIds(product.attribute_values),
      )
    ) {
      patch.attribute_value_ids = fullAttributeValues;
    }

    if (Object.keys(patch).length === 0) {
      setEditing(false);
      setError(null);
      showToast('Không có trường nào thay đổi.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const detail = await adminProductService.updateProduct(product.product_id, patch);
      setProduct(detail);
      populateForm(detail, adminMeta);
      setEditing(false);
      setImageFiles([]);
      showToast('Đã cập nhật sản phẩm.');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể cập nhật sản phẩm.'));
    } finally {
      setBusy(false);
    }
  };

  const cancelProductEdit = () => {
    if (!product || !canDiscard()) return;
    populateForm(product, adminMeta);
    setEditing(false);
    setError(null);
  };

  const uploadImages = async () => {
    if (!canWrite || !product || busy || editing || imageFiles.length === 0) return;
    const fileError = validateProductImageFiles(imageFiles, adminMeta?.image_upload);
    if (fileError) {
      setError(fileError);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const detail = await adminProductService.uploadImages(product.product_id, imageFiles);
      setProduct(detail);
      setImageFiles([]);
      showToast('Đã tải ảnh sản phẩm.');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể tải ảnh sản phẩm.'));
    } finally {
      setBusy(false);
    }
  };

  const moveImage = async (imageId: number, direction: -1 | 1) => {
    if (!canWrite || !product || busy || editing) return;
    const nextOrder = buildMovedImageOrder(orderedImages, imageId, direction);
    if (!nextOrder) return;
    setBusy(true);
    setError(null);
    try {
      const detail = await adminProductService.reorderImages(product.product_id, nextOrder);
      setProduct(detail);
      showToast('Đã cập nhật thứ tự ảnh.');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể đổi thứ tự ảnh.'));
    } finally {
      setBusy(false);
    }
  };

  const deleteImage = async (imageId: number) => {
    if (!canWrite || !product || busy || editing) return;
    if (!window.confirm('Xóa ảnh #' + imageId + ' khỏi sản phẩm?')) return;
    setBusy(true);
    setError(null);
    try {
      await adminProductService.deleteImage(product.product_id, imageId);
      const detail = await adminProductService.getProduct(product.product_id);
      setProduct(detail);
      populateForm(detail, adminMeta);
      showToast('Đã xóa ảnh sản phẩm.');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể xóa ảnh sản phẩm.'));
    } finally {
      setBusy(false);
    }
  };

  const deleteProduct = async () => {
    if (!canWrite || !product || busy) return;
    if (
      !window.confirm(
        'Xóa sản phẩm ' +
          product.sku +
          '? Thao tác có thể bị từ chối nếu sản phẩm có sản phẩm con.',
      )
    )
      return;
    setBusy(true);
    setError(null);
    try {
      await adminProductService.deleteProduct(product.product_id);
      showToast('Đã xóa sản phẩm ' + product.sku + '.');
      onNavigateTab('products', 'Sản phẩm');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể xóa sản phẩm.'));
    } finally {
      setBusy(false);
    }
  };

  return {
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
  };
}

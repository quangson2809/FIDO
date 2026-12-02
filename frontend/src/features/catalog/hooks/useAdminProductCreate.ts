import { adminProductService } from '@/features/catalog/api/adminProductApi';
import type { ProductAttributeDraft } from '@/features/catalog/model/productAttributeForm';
import {
  buildProductCreate,
  emptyProductCreateForm,
  productCreateControlId,
  productCreateServerError,
  productCreateSections as sections,
  validateProductImageFiles,
  type ProductCreateErrors,
  type ProductCreateForm,
  type ProductCreateSection as Section,
} from '@/features/catalog/model/productCreateForm';
import type { AdminCatalogMetaDto, CatalogMetaDto } from '@/features/catalog/types';
import { getApiErrorMessage, normalizeApiError } from '@/shared/api/apiError';
import { useDirtyFormRegistration } from '@/shared/forms/dirtyFormContext';
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
interface CreateOptions {
  catalogMeta: CatalogMetaDto | null;
  adminMeta: AdminCatalogMetaDto | null;
  initialParentId?: number | null;
  canReceiveStock: boolean;
  onClose: (savedId?: number) => void;
  showToast: (message: string) => void;
}
type Phase = 'idle' | 'creating' | 'uploading' | 'upload_failed' | 'create_unconfirmed';
export function useAdminProductCreate({
  catalogMeta,
  adminMeta,
  initialParentId,
  canReceiveStock,
  onClose,
  showToast,
}: CreateOptions) {
  const [initial, setInitial] = useState(() => ({
    ...emptyProductCreateForm,
    parentProductId: initialParentId ? String(initialParentId) : '',
  }));
  const [form, setForm] = useState<ProductCreateForm>(initial);
  const [draft, setDraft] = useState<ProductAttributeDraft>({});
  const [images, setImages] = useState<File[]>([]);
  const [activeSection, setActiveSection] = useState<Section>('basics');
  const [savedId, setSavedId] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [errors, setErrors] = useState<ProductCreateErrors>({});
  const [showSkuLookup, setShowSkuLookup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keep, setKeep] = useState({ categoryId: false, brandId: false, parentProductId: false });
  const inFlight = useRef(false);
  const createAnother = useRef(false);
  const busy = phase === 'creating' || phase === 'uploading';
  const locked = busy || pendingId !== null || phase === 'create_unconfirmed';
  const { canDiscard, clear } = useDirtyFormRegistration(
    pendingId === null &&
      (JSON.stringify(form) !== JSON.stringify(initial) ||
        Object.values(draft).some(Boolean) ||
        images.length > 0),
  );
  const limits = adminMeta?.image_upload;
  const fileError = validateProductImageFiles(images, limits);

  const updateImages = (next: File[] | ((current: File[]) => File[])) => {
    setImages(next);
    setErrors((current) => {
      const remaining = { ...current };
      delete remaining.images;
      return remaining;
    });
  };
  const field = <K extends keyof ProductCreateForm>(key: K, value: ProductCreateForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  };
  const errorFocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    const controlId = errorFocus.current;
    if (!controlId) return;
    errorFocus.current = null;
    const control = document.getElementById(controlId);
    control?.scrollIntoView({ block: 'center' });
    control?.focus({ preventScroll: true });
  }, [errors, activeSection]);

  const publishErrors = (next: ProductCreateErrors) => {
    const controlId = productCreateControlId(Object.keys(next)[0] ?? '');
    const control = document.getElementById(controlId);
    const section = control?.closest<HTMLElement>('[data-create-section]')?.dataset.createSection;
    errorFocus.current = controlId;
    if (section && section in sections) setActiveSection(section as Section);
    setErrors(next);
  };
  const finish = (id: number, close = false) => {
    clear();
    setSavedId(id);
    setPendingId(null);
    setPhase('idle');
    setImages([]);
    setDraft({});
    setErrors({});
    setError(null);
    if (createAnother.current && !close) {
      const next = {
        ...emptyProductCreateForm,
        categoryId: keep.categoryId ? form.categoryId : '',
        brandId: keep.brandId ? form.brandId : '',
        parentProductId: keep.parentProductId ? form.parentProductId : '',
      };
      setInitial(next);
      setForm(next);
      setActiveSection('basics');
      requestAnimationFrame(() => document.getElementById(productCreateControlId('sku'))?.focus());
    } else if (!close) onClose(id);
  };
  const close = () => {
    if (busy) return;
    if (pendingId !== null) {
      const id = pendingId;
      finish(id, true);
      onClose(id);
      showToast('Sản phẩm #' + id + ' đã được lưu. Đóng form không xóa sản phẩm.');
    } else if (canDiscard()) {
      clear();
      onClose();
    }
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current || busy || phase === 'create_unconfirmed') return;
    const submitter = event.nativeEvent instanceof SubmitEvent ? event.nativeEvent.submitter : null;
    const intent = submitter instanceof HTMLButtonElement ? submitter.value : '';
    if (pendingId === null) createAnother.current = intent === 'continue';
    const status = intent === 'activate' ? 'ACTIVE' : intent === 'draft' ? 'DRAFT' : form.status;
    const checked =
      pendingId === null
        ? buildProductCreate({ ...form, status }, draft, catalogMeta, adminMeta)
        : null;
    const validation = { ...checked?.errors };
    if (fileError) validation.images = fileError;
    if (pendingId === null && !canReceiveStock && Number(form.stockQuantity) > 0) {
      setError('Cần quyền xem và ghi kho để nhập tồn đầu kỳ.');
      return;
    }
    if (pendingId !== null && !images.length)
      validation.images = 'Chọn ảnh để thử tải lại hoặc hoàn tất không ảnh.';
    if (Object.keys(validation).length) {
      publishErrors(validation);
      return;
    }
    inFlight.current = true;
    setError(null);
    setErrors({});
    setShowSkuLookup(false);
    setPhase(pendingId === null ? 'creating' : 'uploading');
    let id = pendingId;
    try {
      if (id === null && checked?.payload) {
        const created = await adminProductService.createProduct(checked.payload);
        id = created.product_id;
        setPendingId(id);
      }
      if (id === null) {
        setPhase('idle');
        return;
      }
      if (images.length) {
        setPhase('uploading');
        try {
          await adminProductService.uploadImages(id, images);
        } catch (failure: unknown) {
          setPhase('upload_failed');
          setError(getApiErrorMessage(failure, 'Chưa xác nhận được kết quả tải ảnh.'));
          showToast('Sản phẩm #' + id + ' đã tạo; chưa hoàn tất xác nhận tải ảnh.');
          return;
        }
      }
      finish(id);
      const received = checked?.payload?.initial_stock;
      showToast(
        received
          ? status === 'ACTIVE'
            ? 'Đã kích hoạt sản phẩm và ghi tồn đầu kỳ.'
            : 'Đã lưu sản phẩm và tạo phiếu nhập chờ xác nhận.'
          : 'Đã hoàn tất Sản phẩm #' + id + '.',
      );
    } catch (failure: unknown) {
      const apiError = normalizeApiError(failure);
      const fieldError = productCreateServerError(apiError.code);
      if (fieldError) publishErrors({ [fieldError[0]]: fieldError[1] });
      else setError(getApiErrorMessage(failure, 'Không thể tạo sản phẩm.'));
      setPhase(
        apiError.status === undefined || apiError.status >= 500 ? 'create_unconfirmed' : 'idle',
      );
    } finally {
      inFlight.current = false;
    }
  };

  return {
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
  };
}

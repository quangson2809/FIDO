import { useAuthSession } from '@/features/auth/session/useAuthSession';
import { useCart } from '@/features/cart/hooks/useCart';
import { catalogService } from '@/features/catalog/api/catalogApi';
import { useCatalogMetadata } from '@/features/catalog/hooks/useCatalogMetadata';
import {
  changeFamilySelection,
  memberIsPurchasable,
  memberSelection,
  resolveSelectedMember,
  type FamilySelection,
} from '@/features/catalog/model/productFamilySelection';
import { buildFamilyGallery } from '@/features/catalog/model/productImageOrder';
import type { ProductDetailDto } from '@/features/catalog/types';
import { productDetailPath } from '@/shared/navigation/paths';
import { normalizeApiError } from '@/shared/api/apiError';
import { getStorefrontErrorMessage } from '@/shared/api/storefrontError';
import { useToast } from '@/shared/components/toast/useToast';
import { useRemoteQuery } from '@/shared/hooks/useRemoteQuery';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

export function useProductDetail() {
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const { isAuthenticated } = useAuthSession();
  const navigate = useNavigate();
  const { productId = '' } = useParams<{ productId: string }>();
  const metadata = useCatalogMetadata();
  const [product, setProduct] = useState<ProductDetailDto | null>(null);
  const [selection, setSelection] = useState<FamilySelection>({});
  const recommendationQuery = useRemoteQuery(
    useCallback(() => catalogService.listProducts({ page: 1, page_size: 5 }), []),
  );
  const recommendations = (recommendationQuery.data?.items ?? [])
    .filter((item) => String(item.product_id) !== productId)
    .slice(0, 4);
  const recommendationError = recommendationQuery.error
    ? getStorefrontErrorMessage(
        recommendationQuery.error,
        'Không thể tải sản phẩm gợi ý. Bạn vẫn có thể xem thông tin sản phẩm này.',
      )
    : null;
  const [selectedImage, setSelectedImage] = useState<{
    rootProductId: number;
    url: string;
  } | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) return undefined;
    let active = true;

    const load = async () => {
      setLoading(true);
      setZoomOpen(false);
      try {
        const detail = await catalogService.getProductDetail(productId);
        if (!active) return;
        setProduct(detail);
        setSelection(memberSelection(detail));
        setSelectedImage((current) =>
          current?.rootProductId === detail.family.root_product_id ? current : null,
        );
        setQuantity(1);
        setError(null);
      } catch (requestError: unknown) {
        if (active) {
          const normalizedError = normalizeApiError(requestError);
          const message =
            normalizedError.status === 404
              ? 'Không tìm thấy sản phẩm hoặc sản phẩm không còn được hiển thị.'
              : getStorefrontErrorMessage(
                  requestError,
                  'Không thể tải chi tiết sản phẩm. Vui lòng thử lại.',
                );
          setProduct(null);
          setError(message);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [productId, retry]);

  const openFamilyProduct = (nextProductId: number) => {
    const member = product?.family.members.find((item) => item.product_id === nextProductId);
    if (member) setSelection(memberSelection(member));
    if (String(nextProductId) !== productId) {
      setZoomOpen(false);
      navigate(productDetailPath(nextProductId));
    }
  };

  const selectFamilyOption = (attributeId: number, optionId: number) => {
    if (!product) return;
    const next = changeFamilySelection(product.family.members, selection, attributeId, optionId);
    setSelection(next);
    const resolved = resolveSelectedMember(product.family, next);
    if (resolved && memberIsPurchasable(resolved)) openFamilyProduct(resolved.product_id);
  };

  // Optimistically use already-fetched family data while the selected Product detail loads.
  // Keep Cart disabled until the matching mã sản phẩm is confirmed by the detail API.
  const routedMember = product?.family.members.find(
    (member) => String(member.product_id) === productId,
  );
  const detailReady = product !== null && String(product.product_id) === productId;
  const displayProduct: ProductDetailDto | null =
    product && routedMember && !detailReady ? { ...product, ...routedMember } : product;
  const rootMember = product?.family.members.find(
    (member) => member.product_id === product.family.root_product_id,
  );
  const gallery = product ? buildFamilyGallery(product.family) : [];
  const galleryName = rootMember?.name ?? 'Ảnh sản phẩm';
  const activeImageIndex =
    selectedImage && selectedImage.rootProductId === product?.family.root_product_id
      ? Math.max(0, gallery.indexOf(selectedImage.url))
      : 0;
  const selectImage = (index: number) => {
    const url = gallery[index];
    if (product && url) setSelectedImage({ rootProductId: product.family.root_product_id, url });
  };
  const resolvedMember = product ? resolveSelectedMember(product.family, selection) : undefined;
  const selectionReady =
    detailReady &&
    routedMember !== undefined &&
    resolvedMember?.product_id === routedMember.product_id;
  const availableQuantity = routedMember?.available_quantity ?? 0;
  const purchasable = routedMember ? memberIsPurchasable(routedMember) : false;

  const addCurrentProductToCart = () => {
    if (
      !product ||
      !detailReady ||
      !selectionReady ||
      !purchasable ||
      quantity < 1 ||
      quantity > availableQuantity ||
      product.status !== 'ACTIVE'
    )
      return;
    if (!isAuthenticated) {
      showToast('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.');
      navigate('/login', { state: { from: '/products/' + encodeURIComponent(productId) } });
      return;
    }
    addToCart(product.product_id, product.name ?? product.sku, quantity);
  };

  const openRecommendation = (nextProductId: string) => {
    navigate(productDetailPath(nextProductId));
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  };

  const moveImage = (offset: -1 | 1) => {
    if (gallery.length <= 1) return;
    selectImage((activeImageIndex + offset + gallery.length) % gallery.length);
  };

  return {
    navigate,
    productId,
    metadata,
    product,
    selection,
    recommendationQuery,
    recommendations,
    recommendationError,
    quantity,
    setQuantity,
    zoomOpen,
    setZoomOpen,
    setRetry,
    loading,
    error,
    selectFamilyOption,
    routedMember,
    detailReady,
    displayProduct,
    gallery,
    galleryName,
    activeImageIndex,
    selectImage,
    selectionReady,
    availableQuantity,
    purchasable,
    addCurrentProductToCart,
    openRecommendation,
    moveImage,
  };
}

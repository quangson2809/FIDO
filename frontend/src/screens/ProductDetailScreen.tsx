import { useProductDetail } from '@/features/catalog/hooks/useProductDetail';
import React from 'react';
import { Link } from 'react-router-dom';
import {
  ProductGallerySection,
  ProductPurchasePanel,
  ProductRecommendationsSection,
  ProductSpecsSection,
} from '../features/catalog/components/ProductDetailSections';
import { ProductFamilySelector } from '../features/catalog/components/ProductFamilySelector';
import { ProductLongDescription } from '../features/catalog/components/ProductLongDescription';
import { isColorOrSize } from '../features/catalog/model/productFamilySelection';
import { categoryProductsPath } from '../routes/paths';
import { StorefrontDialog } from '../shared/components/DialogPanels';
import { ImageWithFallback } from '../shared/components/ImageWithFallback';
import { Button } from '../shared/ui/button';

export const ProductDetailScreen: React.FC = () => {
  const {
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
  } = useProductDetail();
  if (!productId) {
    return (
      <div className="min-h-[60vh] bg-[#FFFDF5] p-14 text-center text-sm text-red-700">
        Thiếu mã sản phẩm.
      </div>
    );
  }

  if (loading && (!product || !routedMember)) {
    return (
      <div
        role="status"
        className="min-h-[60vh] bg-[#FFFDF5] p-14 text-center text-sm text-[#687069]"
      >
        Đang tải sản phẩm...
      </div>
    );
  }

  if (error || !product || !displayProduct) {
    return (
      <div className="min-h-[60vh] bg-[#FFFDF5] p-14 text-center">
        <p role="alert" className="text-sm text-red-700">
          {error ?? 'Không tìm thấy sản phẩm hoặc sản phẩm không còn được hiển thị.'}
        </p>
        <Button
          variant="ghost"
          type="button"
          onClick={() => setRetry((value) => value + 1)}
          className="mr-3 mt-5 border px-5 py-3 text-sm"
        >
          Thử lại
        </Button>
        <Button
          variant="ghost"
          type="button"
          onClick={() => navigate('/products')}
          className="mt-5 border border-[#0B2419] bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
        >
          Quay lại sản phẩm
        </Button>
      </div>
    );
  }

  const categoryName =
    product.category &&
    (metadata.data?.categories.find((item) => item.category_id === product.category?.category_id)
      ?.name ??
      product.category.name);
  const brandName =
    product.brand &&
    (metadata.data?.brands.find((item) => item.brand_id === product.brand?.brand_id)?.name ??
      product.brand.name);
  const specItems = [
    categoryName ? { label: 'Danh mục', value: categoryName } : null,
    brandName ? { label: 'Thương hiệu', value: brandName } : null,
    ...product.attribute_values
      .filter((value) => !isColorOrSize(value))
      .map((value) => ({
        label:
          metadata.data?.attributes.find((attribute) => attribute.id === value.attribute_id)
            ?.name ?? value.attribute_name,
        value: value.label || value.value,
      })),
  ].filter((item): item is { label: string; value: string } => item !== null);
  const displayName = displayProduct.name ?? displayProduct.sku;

  return (
    <div className="w-full bg-white text-[#0B2419]">
      <div className="border-b border-[#E2E5DE] bg-[#F5F6F2] px-4 py-3 sm:px-8">
        <nav
          aria-label="Đường dẫn sản phẩm"
          className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 text-[13px] font-medium text-[#606863]"
        >
          <Link to="/" className="hover:text-[#0B2419]">
            Trang chủ
          </Link>
          <span aria-hidden="true">/</span>
          <Link to="/products">Sản phẩm</Link>
          {detailReady && displayProduct.category && (
            <>
              <span aria-hidden="true">/</span>
              <Link
                to={categoryProductsPath(displayProduct.category.category_id)}
                className="hover:text-[#0B2419]"
              >
                {categoryName ?? displayProduct.category.name}
              </Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="min-w-0 font-semibold text-[#0B2419]">
            {displayName}
          </span>
        </nav>
      </div>

      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-7 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:px-14">
        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
          <ProductGallerySection
            productName={galleryName}
            gallery={gallery}
            activeImageIndex={activeImageIndex}
            onSelectImage={selectImage}
            onMoveImage={moveImage}
            onZoom={() => setZoomOpen(true)}
          />
          <ProductSpecsSection items={detailReady ? specItems : []} />
        </div>
        <ProductPurchasePanel
          product={displayProduct}
          quantity={quantity}
          onQuantityChange={setQuantity}
          onAddToCart={addCurrentProductToCart}
          selectionReady={selectionReady}
          availableQuantity={availableQuantity}
          purchasable={purchasable}
        >
          {loading && !detailReady && (
            <p role="status" className="text-xs text-[#687069]">
              Đang cập nhật sản phẩm đã chọn...
            </p>
          )}
          <ProductFamilySelector
            family={product.family}
            selection={selection}
            onSelectOption={selectFamilyOption}
          />
        </ProductPurchasePanel>
      </section>

      <ProductLongDescription description={detailReady ? displayProduct.description : null} />

      {zoomOpen && (
        <StorefrontDialog
          name="Ảnh sản phẩm"
          onClose={() => setZoomOpen(false)}
          className="product-zoom-dialog"
        >
          <div
            className="p-4"
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                moveImage(event.key === 'ArrowLeft' ? -1 : 1);
              }
            }}
          >
            <header className="mb-3 flex items-center justify-between gap-3">
              <p role="status" className="text-sm">
                Ảnh {activeImageIndex + 1} / {gallery.length}
              </p>
              <Button
                variant="ghost"
                autoFocus
                type="button"
                onClick={() => setZoomOpen(false)}
                className="min-h-11 border px-4"
              >
                Đóng ảnh
              </Button>
            </header>
            <ImageWithFallback
              src={gallery[activeImageIndex] ?? ''}
              alt={galleryName}
              loading="eager"
              className="max-h-[66dvh] w-full object-contain"
            />
            {gallery.length > 1 && (
              <nav aria-label="Chuyển ảnh phóng to" className="mt-3 flex justify-between gap-3">
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => moveImage(-1)}
                  className="min-h-11 border px-4"
                >
                  Ảnh trước
                </Button>
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => moveImage(1)}
                  className="min-h-11 border px-4"
                >
                  Ảnh tiếp theo
                </Button>
              </nav>
            )}
          </div>
        </StorefrontDialog>
      )}

      <ProductRecommendationsSection
        recommendations={recommendations}
        loading={recommendationQuery.loading}
        error={recommendationError}
        onRetry={recommendationQuery.reload}
        onOpenProduct={openRecommendation}
        onOpenCatalog={() => navigate('/products')}
      />
    </div>
  );
};

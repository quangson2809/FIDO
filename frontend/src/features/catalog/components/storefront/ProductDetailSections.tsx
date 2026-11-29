import { Button } from '../../../../shared/ui/button';
import React from 'react';
import { StorefrontIcon } from '../../../../shared/components/StorefrontIcon';
import { ImageWithFallback } from '../../../../shared/components/ImageWithFallback';
import { QueryFeedback } from '../../../../shared/components/QueryFeedback';
import type { CatalogProductView, ProductDetailDto } from '../../types';
import { ProductSummaryCard } from './ProductSummaryCard';

const productName = (product: ProductDetailDto): string => product.name ?? product.sku;

export const ProductGallerySection: React.FC<{
  productName: string;
  gallery: readonly string[];
  activeImageIndex: number;
  onSelectImage: (index: number) => void;
  onMoveImage: (offset: -1 | 1) => void;
  onZoom?: () => void;
}> = ({ productName, gallery, activeImageIndex, onSelectImage, onMoveImage, onZoom }) => (
  <div className="min-w-0 space-y-3">
    <div className="flex min-w-0 flex-col-reverse gap-4 md:flex-row md:items-start">
      {gallery.length > 1 && (
        <div className="flex max-w-full gap-3 overflow-x-auto p-1 md:max-h-[640px] md:w-28 md:shrink-0 md:flex-col md:overflow-y-auto">
          {gallery.map((image, index) => (
            <Button
              variant="ghost"
              key={image + '-' + index}
              type="button"
              aria-label={'Xem ảnh ' + (index + 1)}
              aria-pressed={activeImageIndex === index}
              onClick={() => onSelectImage(index)}
              className={
                'group h-28 w-20 shrink-0 overflow-hidden bg-[#F3F4EF] transition md:w-24 ' +
                (activeImageIndex === index
                  ? 'ring-2 ring-[#0B2419] ring-offset-2'
                  : 'ring-1 ring-[#E8E9E3] hover:ring-[#687069]')
              }
            >
              <ImageWithFallback
                src={image}
                alt={productName + ' ' + (index + 1)}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
            </Button>
          ))}
        </div>
      )}
      <div className="group relative aspect-[4/5] min-w-0 flex-1 overflow-hidden bg-[#F3F4EF] shadow-sm">
        {gallery.length > 0 ? (
          <ImageWithFallback
            loading="eager"
            key={gallery[activeImageIndex] ?? gallery[0]}
            src={gallery[activeImageIndex] ?? gallery[0]}
            alt={productName}
            className="h-full w-full object-contain transition-opacity duration-300"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#606863]">
            Chưa có ảnh
          </div>
        )}
        {gallery.length > 0 && onZoom && (
          <Button
            variant="ghost"
            type="button"
            onClick={onZoom}
            className="absolute bottom-4 right-4 min-h-11 bg-white px-4 text-sm shadow-sm"
          >
            Phóng to ảnh
          </Button>
        )}
        {gallery.length > 1 && (
          <>
            <Button
              variant="ghost"
              type="button"
              aria-label="Ảnh trước"
              onClick={() => onMoveImage(-1)}
              className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#0B2419] shadow-md backdrop-blur transition hover:bg-white"
            >
              <StorefrontIcon name="chevron_left" className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              type="button"
              aria-label="Ảnh tiếp theo"
              onClick={() => onMoveImage(1)}
              className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#0B2419] shadow-md backdrop-blur transition hover:bg-white"
            >
              <StorefrontIcon name="chevron_right" className="h-5 w-5" />
            </Button>
          </>
        )}
      </div>
    </div>
  </div>
);

export const ProductSpecsSection: React.FC<{
  items: readonly { label: string; value: string }[];
}> = ({ items }) =>
  items.length > 0 ? (
    <div className="grid grid-cols-2 gap-px overflow-hidden border border-[#E8E9E3] bg-[#E8E9E3] sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="bg-[#FFFDF5] p-4">
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#687069]">
            {item.label}
          </p>
          <p className="mt-1 break-words text-sm font-semibold text-[#0B2419]">{item.value}</p>
        </div>
      ))}
    </div>
  ) : null;

export const ProductPurchasePanel: React.FC<{
  product: ProductDetailDto;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  onAddToCart: () => void;
  children?: React.ReactNode;
  selectionReady?: boolean;
  availableQuantity: number;
  purchasable: boolean;
}> = ({
  product,
  quantity,
  onQuantityChange,
  onAddToCart,
  children,
  selectionReady = true,
  availableQuantity,
  purchasable,
}) => {
  const isActive = product.status === 'ACTIVE';
  const maxQuantity = Math.min(99, Math.max(0, availableQuantity));
  const canPurchase =
    isActive && purchasable && selectionReady && quantity > 0 && quantity <= maxQuantity;
  const displayName = productName(product);

  return (
    <aside className="flex min-w-0 flex-col gap-6 lg:col-span-5 xl:col-span-4">
      <div className="space-y-4 border-b border-[#E8E9E3] pb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#1B5038]">
          FIDO / CATALOG
        </p>
        <h1 className="font-serif text-3xl leading-tight sm:text-4xl">{displayName}</h1>
        <p className="break-words font-mono text-xs text-[#687069]">SKU: {product.sku}</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-serif text-2xl font-bold">
            {product.selling_price.toLocaleString('vi-VN')}₫
          </p>
        </div>
      </div>

      {children}

      <p
        role="status"
        className={
          'text-sm font-medium ' + (purchasable && isActive ? 'text-[#245A32]' : 'text-amber-800')
        }
      >
        {!isActive
          ? 'Sản phẩm hiện chưa khả dụng để mua.'
          : purchasable
            ? 'Còn ' + availableQuantity + ' sản phẩm'
            : 'Hết hàng'}
      </p>

      {isActive && !selectionReady && (
        <p
          role="status"
          className="border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          Chọn đủ tùy chọn của sản phẩm trước khi thêm vào giỏ hàng.
        </p>
      )}

      {isActive && purchasable && quantity > maxQuantity && (
        <p role="status" className="text-sm text-amber-800">
          Số lượng đặt vượt quá tồn kho hiện tại.
        </p>
      )}
      <div className="border-t border-[#E8E9E3] pt-5">
        <div className="flex flex-col items-stretch gap-3 sm:flex-row">
          <div className="flex h-12 shrink-0 items-center justify-center border border-[#D9DDD6] bg-white">
            <Button
              variant="ghost"
              type="button"
              aria-label="Giảm số lượng"
              disabled={quantity <= 1}
              onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
              className="h-full w-10 transition hover:bg-[#F3F4EF] disabled:opacity-40"
            >
              −
            </Button>
            <span className="w-10 text-center font-semibold">{quantity}</span>
            <Button
              variant="ghost"
              type="button"
              aria-label="Tăng số lượng"
              disabled={quantity >= maxQuantity}
              onClick={() => onQuantityChange(Math.min(maxQuantity, quantity + 1))}
              className="h-full w-10 transition hover:bg-[#F3F4EF] disabled:opacity-40"
            >
              +
            </Button>
          </div>
          <Button
            variant="storefront"
            type="button"
            disabled={!canPurchase}
            onClick={onAddToCart}
            className="h-12 flex-1 px-5 tracking-[0.16em] transition hover:bg-[#1B5038] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {!isActive
              ? 'Không khả dụng'
              : !purchasable
                ? 'Hết hàng'
                : !selectionReady
                  ? 'Chọn tùy chọn'
                  : quantity > maxQuantity
                    ? 'Vượt số lượng tồn'
                    : 'Thêm vào giỏ hàng'}
          </Button>
        </div>
      </div>
    </aside>
  );
};

export const ProductRecommendationsSection: React.FC<{
  recommendations: readonly CatalogProductView[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onOpenProduct: (productId: string) => void;
  onOpenCatalog: () => void;
}> = ({ recommendations, loading, error, onRetry, onOpenProduct, onOpenCatalog }) => {
  if (recommendations.length === 0 && !loading && !error) return null;

  return (
    <section aria-label="Sản phẩm khác" className="border-t border-[#E8E9E3] bg-[#FFFDF5]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 lg:px-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#1B5038]">
              Có thể bạn quan tâm
            </p>
            <h2 className="mt-1 font-serif text-3xl">Sản phẩm khác</h2>
          </div>
          <Button variant="secondary" type="button" onClick={onOpenCatalog}>
            Xem sản phẩm
          </Button>
        </div>
        <QueryFeedback variant="storefront" loading={loading} error={error} onRetry={onRetry} />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {recommendations.map((item) => (
            <ProductSummaryCard key={item.id} product={item} onOpenProduct={onOpenProduct} />
          ))}
        </div>
      </div>
    </section>
  );
};

import { Button } from '../../../shared/ui/button';
import { StorefrontIcon } from '../../../shared/components/StorefrontIcon';
import { ImageWithFallback } from '../../../shared/components/ImageWithFallback';
import React, { useRef, useState } from 'react';
import { StorefrontDialog } from '../../../shared/components/DialogPanels';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart';

export const CartDrawer: React.FC = () => {
  const {
    isCartOpen,
    setIsCartOpen,
    cartItems,
    cartSubtotal,
    isCartBusy,
    cartLoading,
    cartError,
    refreshCart,
    removeFromCart,
    clearCart,
    changeCartQuantity,
  } = useCart();
  const navigate = useNavigate();
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const close = () => {
    setDeletingId(null);
    setIsCartOpen(false);
  };
  const removalTrigger = useRef<HTMLButtonElement | null>(null);
  const unavailable = cartItems.some((item) => !item.purchasable);
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = () => {
    if (cartItems.length === 0) return;
    close();
    navigate('/checkout');
  };

  if (!isCartOpen) return null;
  return (
    <StorefrontDialog name="Giỏ hàng của bạn" onClose={close} className="cart-dialog">
      <aside className="flex flex-col bg-[#FDFDFB]" aria-busy={isCartBusy}>
        <header className="shrink-0 border-b border-[#E8E9E3] bg-white px-5 py-5 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <StorefrontIcon
                  name="shopping_bag"
                  className="h-5 w-5 text-[24px] text-[#0B2419]"
                />
                <h2
                  id="cart-drawer-title"
                  className="font-serif text-[22px] tracking-tight text-[#0B2419]"
                >
                  Giỏ hàng của bạn
                </h2>
              </div>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#687069]">
                {itemCount} sản phẩm · lưu trên tài khoản FIDO
              </p>
            </div>
            <Button
              variant="ghost"
              type="button"
              aria-label="Đóng giỏ hàng"
              autoFocus
              onClick={close}
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#424844] transition hover:bg-[#F3F4EF] hover:text-[#0B2419]"
            >
              <StorefrontIcon name="close" className="h-5 w-5 text-[20px]" />
            </Button>
          </div>
        </header>

        <div className="shrink-0 border-b border-[#E8E9E3] bg-[#071A12] px-5 py-3 text-white sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8C75B] text-[#071A12]">
              <StorefrontIcon name="verified_user" className="h-5 w-5 text-[18px]" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E8C75B]">
                Lựa chọn của bạn
              </p>
              <p className="mt-0.5 text-xs text-white/70">
                Kiểm tra sản phẩm trước khi tiếp tục đặt hàng.
              </p>
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {cartLoading && (
            <p role="status" className="py-6 text-sm">
              Đang tải giỏ hàng...
            </p>
          )}
          {isCartBusy && !cartLoading && (
            <p role="status" className="py-3 text-sm">
              Đang cập nhật giỏ hàng...
            </p>
          )}
          {cartError && (
            <div
              role="alert"
              className="mb-4 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {cartError}
              <Button
                variant="secondary"
                type="button"
                disabled={isCartBusy}
                onClick={() => {
                  void refreshCart().catch(() => undefined);
                }}
                className="mt-2"
              >
                Thử lại
              </Button>
            </div>
          )}
          {cartItems.length === 0 && !cartLoading && !cartError ? (
            <div className="flex min-h-[55vh] flex-col items-center justify-center text-center text-[#687069]">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FFFDF5] ring-1 ring-[#E8E9E3]">
                <StorefrontIcon
                  name="production_quantity_limits"
                  className="h-8 w-8 text-4xl text-[#0B2419]/45"
                />
              </div>
              <p className="mt-5 font-serif text-xl text-[#0B2419]">Giỏ hàng đang trống</p>
              <p className="mt-2 max-w-xs text-xs leading-5">
                Chọn sản phẩm từ danh mục để thêm vào giỏ hàng.
              </p>
              <Button
                variant="storefront"
                type="button"
                onClick={() => {
                  close();
                  navigate('/products');
                }}
                className="mt-5 px-5 py-3 tracking-widest transition hover:bg-[#1B5038]"
              >
                Khám phá sản phẩm
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-[#E8E9E3]">
              {cartItems.map((item) => (
                <article key={item.id} className="group flex gap-3 py-4 first:pt-1 sm:gap-4">
                  <div className="relative h-28 w-20 shrink-0 sm:h-32 sm:w-24 overflow-hidden bg-[#F3F4EF] ring-1 ring-[#E8E9E3]">
                    {item.imageUrl ? (
                      <ImageWithFallback
                        alt={item.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        src={item.imageUrl}
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center px-2 text-center text-[10px] text-[#606863]">
                        Chưa có ảnh
                      </span>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#687069]">
                            Sản phẩm
                          </p>
                          <h3 className="mt-0.5 line-clamp-2 font-serif text-[16px] leading-5 text-[#0B2419]">
                            {item.name}
                          </h3>
                        </div>
                        <Button
                          variant="ghost"
                          type="button"
                          disabled={isCartBusy}
                          aria-label="Xóa sản phẩm"
                          onClick={(event) => {
                            removalTrigger.current = event.currentTarget;
                            setDeletingId(item.id);
                          }}
                          className="shrink-0 p-1 text-[#687069] transition hover:bg-red-50 hover:text-[#BA1A1A]"
                        >
                          <StorefrontIcon name="delete_outline" className="h-5 w-5 text-[18px]" />
                        </Button>
                      </div>
                      {deletingId === item.id && (
                        <div
                          role="group"
                          aria-label="Xác nhận xóa sản phẩm"
                          className="mt-3 border border-[#E8C75B] bg-[#FFFDF5] p-3 text-sm"
                        >
                          <p>Xóa {item.name} khỏi giỏ hàng?</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Button
                              variant="ghost"
                              type="button"
                              disabled={isCartBusy}
                              onClick={() => {
                                removeFromCart(item.id);
                                setDeletingId(null);
                              }}
                              className="min-h-11 border border-red-700 px-3 text-red-700"
                            >
                              Xác nhận xóa
                            </Button>
                            <Button
                              variant="ghost"
                              type="button"
                              onClick={() => {
                                setDeletingId(null);
                                removalTrigger.current?.focus();
                              }}
                              className="min-h-11 border px-3"
                            >
                              Giữ sản phẩm
                            </Button>
                          </div>
                        </div>
                      )}
                      {!item.purchasable && (
                        <p role="status" className="mt-2 text-sm text-amber-800">
                          {item.unavailableReason === 'PRODUCT_NOT_AVAILABLE'
                            ? 'Sản phẩm đã ngừng bán. Vui lòng xóa khỏi giỏ để mua các mặt hàng còn lại.'
                            : 'Không đủ tồn kho. Hãy giảm số lượng hoặc xóa sản phẩm.'}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#424844]">
                        {item.sku && (
                          <span className="border border-[#D9DDD6] bg-white px-2 py-1">
                            SKU {item.sku}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-[#E8E9E3]/70 pt-3">
                      <div className="flex h-11 items-center border border-[#D9DDD6] bg-white">
                        <Button
                          variant="ghost"
                          type="button"
                          disabled={isCartBusy || item.quantity <= 1}
                          aria-label="Giảm số lượng"
                          onClick={() => changeCartQuantity(item.id, -1)}
                          className="flex h-full w-11 items-center justify-center transition hover:bg-[#F3F4EF]"
                        >
                          <StorefrontIcon name="remove" className="h-5 w-5 text-[15px]" />
                        </Button>
                        <span className="w-9 text-center text-[13px] font-semibold">
                          {item.quantity}
                        </span>
                        <Button
                          variant="ghost"
                          type="button"
                          disabled={isCartBusy || item.quantity >= item.availableQuantity}
                          aria-label="Tăng số lượng"
                          onClick={() => changeCartQuantity(item.id, 1)}
                          className="flex h-full w-11 items-center justify-center transition hover:bg-[#F3F4EF]"
                        >
                          <StorefrontIcon name="add" className="h-5 w-5 text-[15px]" />
                        </Button>
                      </div>
                      <div className="min-w-0 max-w-full text-right">
                        <p className="text-[10px] text-[#687069]">
                          {item.price.toLocaleString('vi-VN')}₫ / sản phẩm
                        </p>
                        <p className="mt-0.5 font-serif text-lg font-bold text-[#0B2419]">
                          {item.lineTotal.toLocaleString('vi-VN')}₫
                        </p>
                        <p className="mt-1 text-[10px] text-[#687069]">
                          Tồn khả dụng: {item.availableQuantity}
                        </p>
                        {item.quantity > item.availableQuantity && (
                          <p className="mt-1 text-[10px] text-amber-800">
                            Số lượng hiện tại vượt tồn khả dụng; hãy giảm số lượng để tiếp tục.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <footer className="shrink-0 border-t border-[#E8E9E3] bg-white px-5 py-5 shadow-[0_-10px_30px_rgba(7,26,18,0.06)] sm:px-6">
          <div className="space-y-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#687069]">
              <span>Phí giao hàng và giảm giá</span>
              <span>Xem ở bước đặt hàng</span>
            </div>
          </div>
          {cartItems.length > 0 && (
            <div className="mb-3 flex justify-end">
              <Button
                variant="destructive"
                type="button"
                disabled={isCartBusy || cartError !== null}
                onClick={() => {
                  if (window.confirm('Xóa toàn bộ sản phẩm khỏi giỏ hàng?')) clearCart();
                }}
              >
                Xóa toàn bộ giỏ hàng
              </Button>
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-[#E8E9E3] pt-4">
            <span className="text-sm font-bold">Tạm tính</span>
            <span className="font-serif text-2xl font-bold">
              {cartSubtotal.toLocaleString('vi-VN')}₫
            </span>
          </div>
          <Button
            variant="storefront"
            type="button"
            disabled={cartItems.length === 0 || unavailable || isCartBusy || Boolean(cartError)}
            onClick={handleCheckout}
            className="mt-4 flex w-full items-center justify-center gap-2 py-3.5 tracking-[0.18em] transition hover:bg-[#1B5038] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Tiếp tục đặt hàng</span>
            <StorefrontIcon name="arrow_forward" className="h-5 w-5 text-[18px]" />
          </Button>
          <Button
            variant="ghost"
            type="button"
            onClick={() => {
              close();
              navigate('/products');
            }}
            className="mt-2 w-full py-2 text-[11px] font-bold uppercase tracking-wider text-[#606863] transition hover:text-[#0B2419]"
          >
            Tiếp tục mua sắm
          </Button>
        </footer>
      </aside>
    </StorefrontDialog>
  );
};

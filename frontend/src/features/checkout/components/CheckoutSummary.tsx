import { StorefrontIcon } from '@/shared/components/StorefrontIcon';
import { ImageWithFallback } from '@/shared/components/ImageWithFallback';
import { Button } from '@/shared/ui/button';
import { formatCurrency as money } from '@/shared/utils/formatCurrency';
import type { CartViewItem } from '../../cart/types';
import type { CheckoutQuoteDto } from '../types';
interface CheckoutSummaryProps {
  cartItems: CartViewItem[];
  cartSubtotal: number;
  cartLoading: boolean;
  cartError: string | null;
  isCartBusy: boolean;
  refreshCart: () => Promise<void>;
  navigate: (path: string) => void;
  quote: CheckoutQuoteDto | null;
  quoteIsCurrent: boolean;
  quoteLoading: boolean;
  orderSubmitting: boolean;
  uncertainOrder: boolean;
  onConfirm: () => void;
}
export function CheckoutSummary({
  cartItems,
  cartSubtotal,
  cartLoading,
  cartError,
  isCartBusy,
  refreshCart,
  navigate,
  quote,
  quoteIsCurrent,
  quoteLoading,
  orderSubmitting,
  uncertainOrder,
  onConfirm,
}: CheckoutSummaryProps) {
  return (
    <aside className="space-y-5 lg:sticky lg:top-36 lg:self-start">
      <section className="overflow-hidden border border-[#E8E9E3] bg-white shadow-sm">
        <div className="border-b border-[#E8E9E3] bg-[#FFFDF5] px-5 py-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#687069]">
                Sản phẩm đã chọn
              </p>
              <h2 className="font-serif text-xl">Giỏ hàng</h2>
            </div>
            <span className="rounded-full bg-[#0B2419] px-2.5 py-1 text-[10px] font-bold text-[#E8C75B]">
              {cartItems.length} dòng
            </span>
          </div>
        </div>
        {cartLoading ? (
          <p role="status" className="p-6 text-sm">
            Đang tải giỏ hàng...
          </p>
        ) : cartError ? (
          <div role="alert" className="p-6 text-sm text-red-700">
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
              Thử lại giỏ hàng
            </Button>
          </div>
        ) : cartItems.length === 0 ? (
          <div className="p-6 text-sm text-[#687069]">
            Giỏ hàng trống. Hãy chọn sản phẩm trước khi đặt hàng.
            <Button
              variant="secondary"
              type="button"
              onClick={() => navigate('/products')}
              className="mt-3"
            >
              Khám phá sản phẩm
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-[#E8E9E3] px-5">
            {cartItems.map((item) => (
              <div key={item.id} className="grid grid-cols-[48px_minmax(0,1fr)] gap-3 py-4">
                <div className="h-16 w-12 shrink-0 overflow-hidden bg-[#F3F4EF]">
                  {item.imageUrl ? (
                    <ImageWithFallback
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-center text-[9px] text-[#687069]">
                      Chưa có ảnh
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-semibold">{item.name}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wide text-[#687069]">
                    SKU {item.sku || '—'} · x{item.quantity}
                  </p>
                  <p className="mt-1 text-xs text-[#687069]">{money(item.price)} / sản phẩm</p>
                  <p className="mt-1 text-sm font-semibold">{money(item.lineTotal)}</p>
                  {item.quantity > item.availableQuantity && (
                    <p className="mt-1 text-xs text-amber-800">
                      Số lượng vượt tồn khả dụng; hãy điều chỉnh trong giỏ hàng.
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="flex justify-between border-t border-[#E8E9E3] px-5 py-4 text-sm">
          <span>Tạm tính giỏ hàng</span>
          <span className="font-serif text-lg font-bold">{money(cartSubtotal)}</span>
        </div>
      </section>

      <section
        className={`border p-5 shadow-sm ${quoteIsCurrent ? 'border-[#0B2419] bg-white' : 'border-[#E8E9E3] bg-[#FFFDF5]'}`}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#687069]">
              Tổng thanh toán
            </p>
            <h2 className="font-serif text-xl">Báo giá đơn hàng</h2>
          </div>
          {quoteIsCurrent && <StorefrontIcon name="verified" className="h-5 w-5 text-[#1B5038]" />}
        </div>
        {!quote || !quoteIsCurrent ? (
          <p className="mt-3 text-sm leading-6 text-[#687069]">
            Hoàn tất thông tin nhận hàng, rồi kiểm tra báo giá để xem giảm giá, phí giao hàng và
            tổng COD.
          </p>
        ) : (
          <>
            <dl className="mt-5 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt>Tạm tính</dt>
                <dd>{money(quote.subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Giảm giá</dt>
                <dd>-{money(quote.discount_amount)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Phí giao hàng</dt>
                <dd>{money(quote.shipping_fee)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-[#E8E9E3] pt-4">
                <dt className="font-bold">Tổng COD</dt>
                <dd className="font-serif text-xl font-bold">{money(quote.total_amount)}</dd>
              </div>
            </dl>
            <div className="mt-4 divide-y divide-[#E8E9E3] border-y border-[#E8E9E3]">
              {quote.items.map((item) => (
                <div key={item.product_id} className="py-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="font-semibold">{item.product_name}</span>
                    <span className="shrink-0">{money(item.line_total)}</span>
                  </div>
                  <p className="mt-1 text-[10px] text-[#687069]">
                    SKU {item.sku || '—'} · x{item.quantity}
                  </p>
                </div>
              ))}
            </div>
            <Button
              variant="storefront"
              type="button"
              disabled={orderSubmitting || quoteLoading || isCartBusy || Boolean(uncertainOrder)}
              onClick={onConfirm}
              className="mt-5 flex w-full items-center justify-center gap-2 px-5 py-3.5 tracking-[0.16em] transition hover:bg-[#1B5038] disabled:opacity-40"
            >
              <span>
                {orderSubmitting
                  ? 'Đang tạo đơn...'
                  : `Đặt hàng COD · ${money(quote.total_amount)}`}
              </span>
              <StorefrontIcon name="arrow_forward" className="h-5 w-5 text-[18px]" />
            </Button>
          </>
        )}
        {uncertainOrder && (
          <Button
            variant="ghost"
            type="button"
            disabled={orderSubmitting || isCartBusy}
            onClick={onConfirm}
            className="mt-3 min-h-11 w-full border border-[#0B2419] px-4 text-sm font-semibold"
          >
            Xác minh lại đơn đã gửi
          </Button>
        )}
      </section>
    </aside>
  );
}

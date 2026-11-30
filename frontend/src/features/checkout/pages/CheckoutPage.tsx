import { CheckoutConfirmationDialog } from '@/features/checkout/components/CheckoutConfirmationDialog';
import { CheckoutSummary } from '@/features/checkout/components/CheckoutSummary';
import { RecipientForm } from '@/features/checkout/components/RecipientForm';
import { useCheckout } from '@/features/checkout/hooks/useCheckout';
import { FormField } from '@/shared/components/FormField';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { formatCurrency as money } from '@/shared/utils/formatCurrency';
import React from 'react';
import { StorefrontIcon } from '../../../shared/components/StorefrontIcon';

export const CheckoutPage: React.FC = () => {
  const {
    cartItems,
    cartSubtotal,
    isCartBusy,
    cartLoading,
    cartError,
    refreshCart,
    navigate,
    recipient,
    changeRecipient,
    addresses,
    addressChoice,
    profileError,
    setProfileRetry,
    validationVisible,
    setValidationVisible,
    voucherCode,
    setVoucherCode,
    quote,
    profileLoading,
    quoteLoading,
    orderSubmitting,
    confirmationOpen,
    setConfirmationOpen,
    error,
    uncertainOrder,
    invalidateQuote,
    request,
    quoteIsCurrent,
    fieldErrors,
    loadQuote,
    placeOrder,
    handleAddressChoice,
  } = useCheckout();
  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#0B2419]">
      <div className="border-b border-[#E2E5DE] bg-[#F5F6F2] px-4 py-3 sm:px-8">
        <nav className="mx-auto flex max-w-7xl items-center gap-2 text-[13px] text-[#606863]">
          <Button
            variant="ghost"
            type="button"
            onClick={() => navigate('/products')}
            className="hover:text-[#0B2419]"
          >
            Sản phẩm
          </Button>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[#0B2419]">Đặt hàng</span>
        </nav>
      </div>

      <section className="border-b border-[#E8E9E3] bg-[#071A12] text-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8 lg:px-14">
          <p className="text-small font-bold uppercase tracking-[0.24em] text-[#E8C75B]">
            Đặt hàng FIDO
          </p>
          <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl">Xác nhận thông tin nhận hàng</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-on-dark-muted">
                Kiểm tra địa chỉ và tổng tiền trước khi xác nhận đặt hàng.
              </p>
            </div>
            <div className="flex items-center gap-2 text-small font-bold uppercase tracking-wider text-on-dark-muted">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E8C75B] text-[#071A12]">
                1
              </span>
              <span>Thông tin</span>
              <span className="h-px w-6 bg-white/20" />
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full ${quoteIsCurrent ? 'bg-[#E8C75B] text-[#071A12]' : 'border border-white/30'}`}
              >
                2
              </span>
              <span>Báo giá</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:px-14">
        <div className="space-y-6">
          <RecipientForm
            values={recipient}
            onChange={changeRecipient}
            fieldErrors={fieldErrors}
            validationVisible={validationVisible}
            onBlur={() => setValidationVisible(true)}
            addresses={addresses}
            addressChoice={addressChoice}
            onAddressChoice={handleAddressChoice}
            profileLoading={profileLoading}
            profileError={profileError}
            onRetry={() => setProfileRetry((value) => value + 1)}
            disabled={profileLoading || orderSubmitting || Boolean(uncertainOrder)}
          />

          <section className="border border-[#E8E9E3] bg-white p-4 shadow-sm sm:p-7">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFFDF5] text-[#0B2419] ring-1 ring-[#E8E9E3]">
                <StorefrontIcon name="price_check" className="h-5 w-5 text-[20px]" />
              </span>
              <div>
                <p className="text-small font-bold uppercase tracking-wider text-[#687069]">
                  Ưu đãi & tổng tiền
                </p>
                <h2 className="font-serif text-xl">Ưu đãi cho đơn hàng</h2>
              </div>
            </div>
            <div className="mb-5 space-y-3">
              <FormField variant="storefront" label="Mã giảm giá">
                <Input
                  variant="default"
                  maxLength={80}
                  value={voucherCode}
                  disabled={orderSubmitting || quoteLoading || Boolean(uncertainOrder)}
                  onChange={(event) => {
                    setVoucherCode(event.target.value);
                    invalidateQuote();
                  }}
                  placeholder="Nhập mã ưu đãi"
                />
              </FormField>
              {voucherCode && (
                <Button
                  variant="secondary"
                  type="button"
                  disabled={orderSubmitting || quoteLoading || Boolean(uncertainOrder)}

                  onClick={() => {
                    setVoucherCode('');
                    invalidateQuote();
                  }}
                >
                  Xóa mã giảm giá
                </Button>
              )}
              {quoteIsCurrent && quote?.voucher && (
                <p role="status" className="text-sm text-green-800">
                  Đã áp dụng {quote.voucher.code}: giảm {money(quote.discount_amount)}
                </p>
              )}
            </div>
            <Button
              variant="filled"
              type="button"
              disabled={
                cartItems.length === 0 ||
                cartLoading ||
                quoteLoading ||
                profileLoading ||
                orderSubmitting ||
                isCartBusy ||
                Boolean(cartError) ||
                Boolean(uncertainOrder)
              }
              onClick={() => void loadQuote()}
              className="w-full px-6 py-3 tracking-wider disabled:cursor-not-allowed disabled:opacity-40"
            >
              {quoteLoading
                ? 'Đang kiểm tra...'
                : quoteIsCurrent
                  ? 'Cập nhật báo giá'
                  : 'Kiểm tra & báo giá'}
            </Button>
          </section>

          {error && (
            <div
              role="alert"
              className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <p>{error}</p>
              {uncertainOrder && (
                <>
                  <p className="mt-3">
                    Chưa xác nhận được kết quả đặt hàng. Chọn “Xác minh lại đơn đã gửi” để kiểm tra
                    trước khi đặt đơn khác.
                  </p>
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={() => navigate('/orders')}
                    className="mt-3 border border-red-700 px-4 underline"
                  >
                    Kiểm tra đơn hàng của tôi
                  </Button>
                </>
              )}
            </div>
          )}
        </div>

        <CheckoutSummary
          cartItems={cartItems}
          cartSubtotal={cartSubtotal}
          cartLoading={cartLoading}
          cartError={cartError}
          isCartBusy={isCartBusy}
          refreshCart={refreshCart}
          navigate={navigate}
          quote={quote}
          quoteIsCurrent={quoteIsCurrent}
          quoteLoading={quoteLoading}
          orderSubmitting={orderSubmitting}
          uncertainOrder={Boolean(uncertainOrder)}
          onConfirm={() => setConfirmationOpen(true)}
        />
      </section>

      {confirmationOpen && quote && (
        <CheckoutConfirmationDialog
          request={uncertainOrder?.request ?? request}
          quote={uncertainOrder?.quote ?? quote}
          busy={orderSubmitting}
          current={(Boolean(uncertainOrder) || quoteIsCurrent) && (!isCartBusy || orderSubmitting)}
          error={error}
          replaying={Boolean(uncertainOrder)}
          onCancel={() => setConfirmationOpen(false)}
          onConfirm={() => void placeOrder()}
        />
      )}
    </div>
  );
};

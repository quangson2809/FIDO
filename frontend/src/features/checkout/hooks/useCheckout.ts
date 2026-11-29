import { profileService } from '@/features/auth/api/profileService';
import type { AddressDto } from '@/features/auth/types';
import { useCart } from '@/features/cart/hooks/useCart';
import { checkoutService } from '@/features/checkout/api/checkoutApi';
import { buildCheckoutQuoteKey } from '@/features/checkout/model/checkoutQuoteKey';
import { recipientErrors } from '@/features/checkout/model/recipientValidation';
import type { CheckoutQuoteDto, CheckoutRequest, RecipientDraft } from '@/features/checkout/types';
import { normalizeApiError } from '@/services/http/apiError';
import { getStorefrontErrorMessage } from '@/services/http/storefrontError';
import { useToast } from '@/shared/components/toast/useToast';
import { formatCurrency as money } from '@/shared/utils/formatCurrency';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
interface PendingCheckout {
  request: CheckoutRequest;
  quote: CheckoutQuoteDto;
  idempotencyKey: string;
}

const createIdempotencyKey = (): string => {
  if (typeof window !== 'undefined' && typeof window.crypto?.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
};

export function useCheckout() {
  const {
    cartItems,
    cartSubtotal,
    cartRevision,
    isCartBusy,
    cartLoading,
    cartError,
    refreshCart,
    withCartLock,
    synchronizePurchasedCart,
  } = useCart();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [province, setProvince] = useState('');
  const [district, setDistrict] = useState('');
  const [ward, setWard] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [addresses, setAddresses] = useState<AddressDto[]>([]);
  const [addressChoice, setAddressChoice] = useState('new');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileRetry, setProfileRetry] = useState(0);
  const [validationVisible, setValidationVisible] = useState(false);
  const [voucherCode, setVoucherCode] = useState('');
  const [quote, setQuote] = useState<CheckoutQuoteDto | null>(null);
  const [quotedRequestKey, setQuotedRequestKey] = useState<string | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const submittingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [uncertainOrder, setUncertainOrder] = useState<PendingCheckout | null>(null);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const me = await profileService.getMe();
        if (!active) return;
        setRecipientName((current) => current || me.account.full_name || '');
        setPhone((current) => current || me.account.phone);
        setAddresses(me.addresses);
        setProfileError(null);
      } catch (requestError: unknown) {
        if (active) {
          const status = normalizeApiError(requestError).status;
          if (status === 401) {
            navigate('/login', { state: { from: '/checkout' }, replace: true });
          } else {
            setProfileError(
              getStorefrontErrorMessage(
                requestError,
                'Không thể tải địa chỉ đã lưu. Bạn vẫn có thể nhập thông tin nhận hàng.',
              ),
            );
          }
        }
      } finally {
        if (active) setProfileLoading(false);
      }
    };

    void loadProfile();
    return () => {
      active = false;
    };
  }, [navigate, profileRetry]);

  const invalidateQuote = () => {
    if (uncertainOrder) return;
    setQuote(null);
    setQuotedRequestKey(null);
    setError(null);
  };

  const request = useMemo<CheckoutRequest>(
    () => ({
      recipient_name: recipientName.trim(),
      recipient_phone: phone.trim(),
      province: province.trim(),
      district: district.trim(),
      ward: ward.trim(),
      address_line: addressLine.trim(),
      voucher_code: voucherCode.trim() || null,
    }),
    [recipientName, phone, province, district, ward, addressLine, voucherCode],
  );

  const currentRequestKey = buildCheckoutQuoteKey(request, cartRevision);
  const quoteIsCurrent = quote !== null && quotedRequestKey === currentRequestKey;
  const fieldErrors = recipientErrors(request);
  const formIsValid = !Object.values(fieldErrors).some(Boolean);
  const canRequestQuote = request.recipient_phone.length > 0 && cartItems.length > 0;

  const focusFirstInvalidField = () => {
    const fieldOrder: Array<[keyof typeof fieldErrors, string]> = [
      ['name', 'checkout-name'],
      ['phone', 'checkout-phone'],
      ['province', 'checkout-province'],
      ['district', 'checkout-district'],
      ['ward', 'checkout-ward'],
      ['addressLine', 'checkout-address-line'],
    ];
    const firstInvalid = fieldOrder.find(([key]) => Boolean(fieldErrors[key]));
    if (firstInvalid) document.getElementById(firstInvalid[1])?.focus();
  };

  const handleUnauthorized = (requestError: unknown): boolean => {
    if (normalizeApiError(requestError).status !== 401) return false;
    navigate('/login', { state: { from: '/checkout' }, replace: true });
    return true;
  };

  const loadQuote = async () => {
    if (isCartBusy || quoteLoading || uncertainOrder) return;
    setValidationVisible(true);
    if (!formIsValid) {
      focusFirstInvalidField();
      return;
    }
    if (!canRequestQuote || cartError) {
      setError(
        cartError
          ? 'Cần tải lại giỏ hàng thành công trước khi kiểm tra báo giá.'
          : 'Cần có sản phẩm trong giỏ hàng và thông tin nhận hàng đầy đủ.',
      );
      return;
    }

    const submittedRequest = request;
    const submittedRequestKey = currentRequestKey;
    setQuoteLoading(true);
    setError(null);
    try {
      const result = await withCartLock(() => checkoutService.quote(submittedRequest));
      setQuote(result);
      setQuotedRequestKey(submittedRequestKey);
    } catch (requestError: unknown) {
      setQuote(null);
      setQuotedRequestKey(null);
      if (!handleUnauthorized(requestError)) {
        setError(
          getStorefrontErrorMessage(
            requestError,
            'Không thể tạo báo giá. Kiểm tra thông tin nhận hàng và số lượng tồn kho.',
          ),
        );
      }
    } finally {
      setQuoteLoading(false);
    }
  };

  const placeOrder = async () => {
    if (!confirmationOpen || isCartBusy || submittingRef.current) return;
    if (!uncertainOrder && !quoteIsCurrent) return;

    const submission: PendingCheckout | null =
      uncertainOrder ??
      (quote
        ? {
            request: { ...request, confirmation_token: quote.confirmation_token },
            quote,
            idempotencyKey: createIdempotencyKey(),
          }
        : null);
    if (!submission) {
      setError('Chưa có báo giá hiện hành. Vui lòng kiểm tra lại trước khi đặt hàng.');
      setConfirmationOpen(false);
      return;
    }

    submittingRef.current = true;
    setOrderSubmitting(true);
    setError(null);
    try {
      await withCartLock(async () => {
        const result = await checkoutService.createOrder(
          submission.request,
          submission.idempotencyKey,
        );
        synchronizePurchasedCart();
        if (result.total !== submission.quote.total_amount) {
          showToast(`Đơn đã được tạo. Tổng thanh toán khi nhận hàng: ${money(result.total)}.`);
        }
        navigate(`/checkout/success/${result.order_id}`);
      });
    } catch (requestError: unknown) {
      const status = normalizeApiError(requestError).status;
      if (
        status === 409 &&
        normalizeApiError(requestError).code === 'CHECKOUT_RECONFIRMATION_REQUIRED'
      ) {
        const refreshed = await checkoutService.quote(submission.request).catch(() => null);
        setUncertainOrder(null);
        setConfirmationOpen(false);
        setQuote(refreshed);
        setQuotedRequestKey(refreshed ? currentRequestKey : null);
        setError(
          'Giá hoặc ưu đãi đã thay đổi. Chưa tạo đơn. Vui lòng xem báo giá mới và xác nhận lại.',
        );
        return;
      }
      if (status === undefined || status >= 500) {
        // A retry must reuse the same key and exact request to avoid duplicate orders.
        setUncertainOrder(submission);
      } else {
        setUncertainOrder(null);
        setQuote(null);
        setQuotedRequestKey(null);
      }

      if (!handleUnauthorized(requestError)) {
        setError(
          getStorefrontErrorMessage(
            requestError,
            'Chưa nhận được xác nhận đặt hàng. Hãy xác minh lại yêu cầu đã gửi trước khi tạo đơn khác.',
          ),
        );
      }
      setConfirmationOpen(false);
    } finally {
      submittingRef.current = false;
      setOrderSubmitting(false);
    }
  };

  const handleAddressChoice = (value: string) => {
    setAddressChoice(value);
    if (value !== 'new') {
      const saved = addresses.find((item) => String(item.address_id) === value);
      if (saved) {
        setRecipientName(saved.recipient_name ?? '');
        setPhone(saved.recipient_phone ?? '');
        setProvince(saved.province ?? '');
        setDistrict(saved.district ?? '');
        setWard(saved.ward ?? '');
        setAddressLine(saved.address_line ?? '');
      }
    }
    invalidateQuote();
  };

  const changeRecipient = (field: keyof RecipientDraft, value: string) => {
    const setters = {
      recipientName: setRecipientName,
      phone: setPhone,
      province: setProvince,
      district: setDistrict,
      ward: setWard,
      addressLine: setAddressLine,
    };
    setters[field](value);
    invalidateQuote();
  };

  return {
    cartItems,
    cartSubtotal,
    isCartBusy,
    cartLoading,
    cartError,
    refreshCart,
    navigate,
    recipient: { recipientName, phone, province, district, ward, addressLine },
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
  };
}

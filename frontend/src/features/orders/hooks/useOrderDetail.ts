import { orderService } from '@/features/orders/api/service';
import type { OrderCustomerDetailDto } from '@/features/orders/types';
import { normalizeApiError } from '@/services/http/apiError';
import { getStorefrontErrorMessage } from '@/services/http/storefrontError';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function useOrderDetail(orderId: string) {
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderCustomerDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; message: string } | null>(
    null,
  );
  const requestGeneration = useRef(0);
  // Chặn cả hai cú bấm xảy ra trước khi React kịp cập nhật trạng thái disabled.
  const cancellationInFlight = useRef(false);

  useEffect(() => {
    if (!orderId) return undefined;

    let active = true;
    const generation = ++requestGeneration.current;
    const loadOrder = async () => {
      setLoading(true);
      try {
        const detail = await orderService.getOrder(orderId);
        if (active) {
          setOrder(detail);
          setError(null);
        }
      } catch (requestError: unknown) {
        if (active) {
          setOrder(null);
          setError(getStorefrontErrorMessage(requestError, 'Không thể tải chi tiết đơn hàng.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadOrder();
    return () => {
      active = false;
      requestGeneration.current = generation + 1;
    };
  }, [orderId, retry]);

  const cancelOrder = async () => {
    if (cancellationInFlight.current || !order?.allowed_actions?.includes('CANCEL')) return;
    cancellationInFlight.current = true;
    const generation = requestGeneration.current;
    setCancelling(true);
    setFeedback(null);
    try {
      const cancelled = await orderService.cancelOrder(orderId);
      if (generation !== requestGeneration.current) return;
      setOrder(cancelled);
      setCancelOpen(false);
      setFeedback({ kind: 'success', message: 'Đã hủy đơn hàng.' });
    } catch (requestError) {
      if (generation !== requestGeneration.current) return;
      setCancelOpen(false);
      const conflict = normalizeApiError(requestError).status === 409;
      setFeedback({
        kind: 'error',
        message: conflict
          ? 'Đơn hàng đã thay đổi hoặc không còn đủ điều kiện hủy. Vui lòng kiểm tra trạng thái mới.'
          : getStorefrontErrorMessage(requestError, 'Chưa thể hủy đơn hàng. Vui lòng thử lại.'),
      });
      if (conflict) setRetry((value) => value + 1);
    } finally {
      cancellationInFlight.current = false;
      if (generation === requestGeneration.current) setCancelling(false);
    }
  };

  return {
    navigate,
    order,
    loading,
    error,
    setRetry,
    cancelOpen,
    setCancelOpen,
    cancelling,
    feedback,
    cancelOrder,
  };
}

import { orderService } from '@/features/orders/api/service';
import type { OrderPage, OrderStatus } from '@/features/orders/types';
import { getStorefrontErrorMessage } from '@/services/http/storefrontError';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function useMyOrders() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<OrderStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<OrderPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const result = await orderService.getOrders({
          ...(status === 'ALL' ? {} : { order_status: status }),
          page,
          page_size: 10,
        });
        if (active) {
          setOrders(result);
          setError(null);
        }
      } catch (requestError: unknown) {
        if (active) {
          setOrders(null);
          setError(getStorefrontErrorMessage(requestError, 'Không thể tải danh sách đơn hàng.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [page, status, retry]);

  const changeStatus = (value: OrderStatus | 'ALL') => {
    setStatus(value);
    setPage(1);
  };

  return { navigate, status, page, setPage, orders, loading, setRetry, error, changeStatus };
}

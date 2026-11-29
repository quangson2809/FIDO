import { profileService } from '@/features/auth/api/profileService';
import { adminOrderService } from '@/features/orders/api/adminService';
import type { AdminOrderAction, AdminOrderDetailDto } from '@/features/orders/types';
import { getApiErrorMessage } from '@/services/http/apiError';
import { useDirtyForm } from '@/shared/admin/dirtyFormContext';
import { useToast } from '@/shared/components/toast/useToast';
import { useEffect, useState } from 'react';
import { adminOrderActionLabels as actionLabel } from '../model/orderLabels';
export function useAdminOrderDetail(orderId: number) {
  const { showToast } = useToast();
  const [order, setOrder] = useState<AdminOrderDetailDto | null>(null);
  const [permissions, setPermissions] = useState<Set<string>>(new Set());
  const [superAdmin, setSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  useDirtyForm(Boolean(reason));
  const [revision, setRevision] = useState(0);
  const applyOrder = (detail: AdminOrderDetailDto) => setOrder(detail);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setOrder(null);
      try {
        const [detail, me] = await Promise.all([
          adminOrderService.get(orderId),
          profileService.getMe(),
        ]);
        if (!active) return;
        applyOrder(detail);
        setPermissions(new Set(me.permissions.map((permission) => permission.code)));
        setSuperAdmin(me.roles.some((role) => role.code === 'SUPERADMIN'));
        setError(null);
      } catch (requestError: unknown) {
        if (active)
          setError(
            getApiErrorMessage(
              requestError,
              'Không thể tải chi tiết đơn hàng quản trị hoặc tài khoản không có quyền phù hợp.',
            ),
          );
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [orderId, revision]);

  const can = (permission: string) => superAdmin || permissions.has(permission);

  const runOrderAction = async (action: AdminOrderAction) => {
    if (!order || busy) return;
    if (
      !window.confirm(
        `${actionLabel[action]} đơn ${order.order_code}?\n${action === 'CONFIRM' ? 'Xác nhận sẽ kiểm tra và trừ tồn kho.' : action === 'CANCEL' ? 'Đơn sẽ chuyển sang đã hủy; tồn kho được xử lý theo trạng thái hiện tại.' : 'Trạng thái đơn hàng sẽ được cập nhật.'}`,
      )
    )
      return;
    setBusy(true);
    setError(null);
    try {
      applyOrder(
        await adminOrderService.action(order.order_id, {
          action,
          reason: reason.trim() || null,
        }),
      );
      setReason('');
      showToast('Đã cập nhật đơn hàng.');
    } catch (requestError: unknown) {
      setError(
        getApiErrorMessage(
          requestError,
          'Không thể thực hiện action. Trạng thái, quyền hoặc điều kiện nghiệp vụ có thể đã thay đổi.',
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const collectCod = async () => {
    if (!order || busy) return;
    if (
      !window.confirm(
        `Xác nhận đã giao hàng và thu đủ ${order.payment.amount_due.toLocaleString('vi-VN')}₫ COD cho đơn ${order.order_code}?`,
      )
    )
      return;
    setBusy(true);
    setError(null);
    try {
      applyOrder(
        await adminOrderService.paymentAction(order.order_id, 'COMPLETE_DELIVERY_AND_COLLECT_COD'),
      );
      showToast('Đã hoàn tất giao hàng và ghi nhận thu COD.');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể hoàn tất giao hàng và thu COD.'));
    } finally {
      setBusy(false);
    }
  };

  const acceptReturn = async () => {
    if (!order || busy || !reason.trim()) return;
    if (
      !window.confirm(
        `Tiếp nhận trả hàng cho đơn ${order.order_code}? Thao tác đồng thời ghi nhận hoàn tiền toàn bộ, không tự động nhập lại kho. Lý do: ${reason.trim()}`,
      )
    )
      return;
    setBusy(true);
    setError(null);
    try {
      applyOrder(
        await adminOrderService.returnOrder(order.order_id, {
          action: 'RETURN_AND_REFUND_FULL',
          reason: reason.trim(),
        }),
      );
      setReason('');
      showToast('Đã cập nhật đơn hàng.');
    } catch (requestError: unknown) {
      setError(
        getApiErrorMessage(
          requestError,
          'Không thể tiếp nhận trả hàng. Cần đơn đã hoàn tất và quyền ORDER_AFTER_SALES cùng ORDER_PAYMENT.',
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  return {
    order,
    loading,
    busy,
    error,
    reason,
    setReason,
    setRevision,
    can,
    runOrderAction,
    collectCod,
    acceptReturn,
  };
}

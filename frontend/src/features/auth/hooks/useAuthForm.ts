import { authService } from '@/features/auth/api/service';
import { isAdminProfile } from '@/features/auth/session/sessionAccess';
import { useAuthSession } from '@/features/auth/session/useAuthSession';
import { useCart } from '@/features/cart/hooks/useCart';
import { getStorefrontErrorMessage } from '@/services/http/storefrontError';
import { useToast } from '@/shared/components/toast/useToast';
import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
type AuthMode = 'login' | 'register';
export function useAuthForm(adminOnly: boolean) {
  const { refreshCart } = useCart();
  const { showToast } = useToast();
  const { login, logout, refreshProfile } = useAuthSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<AuthMode>('login');
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const identifier = phone.trim();
    const registrationName = fullName.trim();
    if (!identifier || !password || (!adminOnly && mode === 'register' && !registrationName)) {
      showToast(
        !identifier
          ? 'Vui lòng nhập số điện thoại.'
          : !password
            ? 'Vui lòng nhập mật khẩu.'
            : 'Vui lòng nhập họ và tên.',
      );
      return;
    }

    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      if (!adminOnly && mode === 'register') {
        await authService.register(identifier, registrationName, email.trim() || null, password);
        const registeredProfile = await refreshProfile();
        if (!registeredProfile) {
          throw new Error('Không thể xác minh phiên đăng ký.');
        }
        try {
          await refreshCart();
        } catch {
          // Cart has its own recoverable UI path.
        }
        showToast('Đăng ký thành công.');
        navigate('/account', { replace: true });
        return;
      }

      const me = await login(identifier, password);
      const isInternalUser = isAdminProfile(me);

      if (adminOnly && !isInternalUser) {
        logout();
        showToast('Tài khoản này không có quyền truy cập khu vực quản trị.');
        return;
      }

      try {
        await refreshCart();
      } catch {
        // Cart has its own recoverable UI path.
      }

      showToast('Đăng nhập thành công.');
      const state = location.state;
      const requestedPath =
        state && typeof state === 'object' && 'from' in state && typeof state.from === 'string'
          ? state.from
          : null;
      const customerDestination =
        requestedPath && !requestedPath.startsWith('/admin') ? requestedPath : '/account';
      navigate(isInternalUser ? '/admin/dashboard' : customerDestination, { replace: true });
    } catch (requestError: unknown) {
      const message = getStorefrontErrorMessage(
        requestError,
        !adminOnly && mode === 'register'
          ? 'Đăng ký thất bại. Kiểm tra dữ liệu tài khoản.'
          : 'Đăng nhập thất bại. Kiểm tra số điện thoại hoặc mật khẩu.',
      );
      setError(message);
      showToast(message);
    } finally {
      setSubmitting(false);
    }
  };

  return {
    navigate,
    mode,
    setMode,
    phone,
    setPhone,
    fullName,
    setFullName,
    email,
    setEmail,
    password,
    setPassword,
    error,
    submitting,
    handleSubmit,
  };
}

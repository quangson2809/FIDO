import { useAuthForm } from '@/features/auth/hooks/useAuthForm';
import React from 'react';
import { Button } from '../../../shared/ui/button';
import { Input } from '../../../shared/ui/input';
import { Label } from '../../../shared/ui/label';

interface AuthScreenProps {
  adminOnly?: boolean;
}

export const AuthPage: React.FC<AuthScreenProps> = ({ adminOnly = false }) => {
  const {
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
  } = useAuthForm(adminOnly);
  return (
    <div
      className={`flex min-h-screen items-center justify-center px-4 py-12 text-[#0B2419] ${adminOnly ? 'bg-[#071A12]' : 'bg-[#FAF9F5]'}`}
    >
      <div
        className={`w-full max-w-md border px-6 py-8 shadow-xl sm:px-10 ${adminOnly ? 'border-white/10 bg-[#FFFDF5]' : 'border-[#0B2419]/10 bg-white'}`}
      >
        <div className="mb-6 text-center">
          <p
            className={`${adminOnly ? 'text-[11px]' : 'text-small'} font-semibold uppercase tracking-[0.25em] text-forest-deep/60`}
          >
            {adminOnly ? 'Quản trị FIDO' : 'FIDO Fashion'}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold">
            {adminOnly ? 'Đăng nhập quản trị' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
          </h1>
          {adminOnly && (
            <p className="mt-2 text-xs leading-5 text-[#687069]">
              Khu vực này chỉ dành cho tài khoản ADMIN hoặc SUPERADMIN.
            </p>
          )}
        </div>

        {!adminOnly && (
          <div className="mb-6 flex border-b border-[#0B2419]/10 text-xs font-semibold uppercase tracking-wider">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 border-b-2 py-3 ${mode === 'login' ? 'border-[#0B2419]' : 'border-transparent text-[#0B2419]/40'}`}
            >
              Đăng nhập
            </Button>
            <Button
              variant="ghost"
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 border-b-2 py-3 ${mode === 'register' ? 'border-[#0B2419]' : 'border-transparent text-[#0B2419]/40'}`}
            >
              Đăng ký
            </Button>
          </div>
        )}

        {!adminOnly && error && (
          <p role="alert" className="mb-4 text-sm text-red-700">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-5">
          <Label className="block space-y-1">
            <span className="text-xs font-medium">Số điện thoại *</span>
            <Input
              variant="auth"
              type="tel"
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              autoComplete="tel"
            />
          </Label>
          {!adminOnly && mode === 'register' && (
            <Label className="block space-y-1">
              <span className="text-xs font-medium">Họ và tên *</span>
              <Input
                variant="auth"
                type="text"
                required
                maxLength={150}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                autoComplete="name"
              />
            </Label>
          )}
          {!adminOnly && mode === 'register' && (
            <Label className="block space-y-1">
              <span className="text-xs font-medium">Email</span>
              <Input
                variant="auth"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
              />
            </Label>
          )}
          <Label className="block space-y-1">
            <span className="text-xs font-medium">Mật khẩu *</span>
            <Input
              variant="auth"
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </Label>
          <Button
            variant="filled"
            type="submit"
            disabled={submitting}
            className="w-full py-3 tracking-widest disabled:opacity-50"
          >
            {submitting
              ? 'Đang xử lý...'
              : adminOnly
                ? 'Vào trang quản trị'
                : mode === 'login'
                  ? 'Đăng nhập'
                  : 'Tạo tài khoản'}
          </Button>
          {mode === 'login' && (
            <a href="/account-recovery" className="block py-3 text-sm underline">
              Quên mật khẩu?
            </a>
          )}
        </form>

        {adminOnly && (
          <Button
            variant="secondary"
            type="button"
            onClick={() => navigate('/')}
            className="mt-5 w-full"
          >
            Quay lại cửa hàng
          </Button>
        )}
      </div>
    </div>
  );
};

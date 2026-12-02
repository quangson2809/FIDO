import React, { type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthSession } from '@/features/auth/session/useAuthSession';
import { QueryFeedback } from '@/shared/components/QueryFeedback';
import { APP_PATHS } from '@/shared/navigation/paths';
import { RouteFallback } from './RouteFallback';

export const RequireAuthenticated: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { status, sessionError, refreshProfile, isAuthenticated } = useAuthSession();
  const location = useLocation();

  if (status === 'checking')
    return sessionError ? (
      <div className="mx-auto max-w-xl p-6">
        <QueryFeedback
          variant="storefront"
          error={sessionError}
          onRetry={() => {
            void refreshProfile().catch(() => undefined);
          }}
        />
      </div>
    ) : (
      <RouteFallback />
    );

  if (!isAuthenticated) {
    return (
      <Navigate
        to={APP_PATHS.auth}
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return <>{children}</>;
};

export const RequireAdmin: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { status, sessionError, refreshProfile, isAuthenticated, isAdmin } = useAuthSession();

  if (status === 'checking') {
    if (sessionError)
      return (
        <div className="mx-auto max-w-xl p-6">
          <QueryFeedback
            variant="storefront"
            error={sessionError}
            onRetry={() => {
              void refreshProfile().catch(() => undefined);
            }}
          />
        </div>
      );
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#071A12] text-sm text-white/70">
        Đang kiểm tra quyền quản trị...
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to={APP_PATHS.adminLogin} replace />;
  if (!isAdmin) return <Navigate to={APP_PATHS.profile} replace />;

  return <>{children}</>;
};

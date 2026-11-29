import type { ReactNode } from 'react';
import { AuthSessionProvider } from '@/features/auth/session/AuthSessionProvider';
import { CartProvider } from '@/features/cart/context/CartProvider';
import { ToastProvider } from '@/shared/components/toast/ToastProvider';
import { ToastViewport } from '@/shared/components/toast/ToastViewport';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthSessionProvider>
      <ToastProvider>
        <CartProvider>
          {children}
          <ToastViewport />
        </CartProvider>
      </ToastProvider>
    </AuthSessionProvider>
  );
}

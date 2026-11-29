import React, { lazy } from 'react';
import { Outlet } from 'react-router-dom';
import { StorefrontFooter } from './StorefrontFooter';
import { StorefrontHeader } from './StorefrontHeader';
const CartDrawer = lazy(() =>
  import('@/features/cart/components/CartDrawer').then((module) => ({
    default: module.CartDrawer,
  })),
);

export const StorefrontLayout: React.FC = () => (
  <div className="storefront flex min-h-screen flex-col bg-[#FAF9F5] text-[#0B2419]">
    <a href="#storefront-main" className="sr-only focus:not-sr-only focus:bg-white focus:p-4">
      Đến nội dung chính
    </a>
    <StorefrontHeader />
    <main id="storefront-main" tabIndex={-1} className="flex-1 pb-8">
      <Outlet />
    </main>
    <CartDrawer />
    <StorefrontFooter />
  </div>
);

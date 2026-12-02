import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { DirtyFormProvider } from '../../shared/forms/DirtyFormProvider';
import {
  ADMIN_DETAIL_PATHS,
  ADMIN_PATHS,
  ADMIN_PRODUCT_CREATE_PATH,
  APP_PATHS,
  toAdminChildPath,
} from '../../shared/navigation/paths';
import { StorefrontLayout } from '../layouts/storefront/StorefrontLayout';
import { RouteFallback } from './RouteFallback';
import { RequireAdmin, RequireAuthenticated } from './RouteGuards';

const AccountRecoveryPage = lazy(() =>
  import('../../features/auth/pages/AccountRecoveryPage').then((module) => ({
    default: module.AccountRecoveryPage,
  })),
);

const HomePage = lazy(() =>
  import('../../features/home/pages/HomePage').then((module) => ({ default: module.HomePage })),
);
const CatalogPage = lazy(() =>
  import('../../features/catalog/pages/CatalogPage').then((module) => ({
    default: module.CatalogPage,
  })),
);
const CategoryProductsPage = lazy(() =>
  import('../../features/catalog/pages/CategoryProductsPage').then((module) => ({
    default: module.CategoryProductsPage,
  })),
);
const ProductDetailPage = lazy(() =>
  import('../../features/catalog/pages/ProductDetailPage').then((module) => ({
    default: module.ProductDetailPage,
  })),
);
const CheckoutPage = lazy(() =>
  import('../../features/checkout/pages/CheckoutPage').then((module) => ({
    default: module.CheckoutPage,
  })),
);
const OrderSuccessPage = lazy(() =>
  import('../../features/checkout/pages/OrderSuccessPage').then((module) => ({
    default: module.OrderSuccessPage,
  })),
);
const OrderDetailPage = lazy(() =>
  import('../../features/orders/pages/OrderDetailPage').then((module) => ({
    default: module.OrderDetailPage,
  })),
);
const MyOrdersPage = lazy(() =>
  import('../../features/orders/pages/MyOrdersPage').then((module) => ({
    default: module.MyOrdersPage,
  })),
);
const AboutPage = lazy(() =>
  import('../../features/content/pages/AboutPage').then((module) => ({
    default: module.AboutPage,
  })),
);
const PolicyPage = lazy(() =>
  import('../../features/content/pages/PolicyPage').then((module) => ({
    default: module.PolicyPage,
  })),
);
const AuthPage = lazy(() =>
  import('../../features/auth/pages/AuthPage').then((module) => ({ default: module.AuthPage })),
);
const ProfilePage = lazy(() =>
  import('../../features/auth/pages/ProfilePage').then((module) => ({
    default: module.ProfilePage,
  })),
);
const AdminLayout = lazy(() =>
  import('../layouts/admin/AdminLayout').then((module) => ({ default: module.AdminLayout })),
);

const AdminDashboardRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminDashboardRoute })),
);
const AdminProductsRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminProductsRoute })),
);
const AdminProductCreateRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminProductCreateRoute })),
);
const AdminProductDetailRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminProductDetailRoute })),
);
const AdminCategoriesRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminCategoriesRoute })),
);
const AdminBrandsRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminBrandsRoute })),
);
const AdminAttributesRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminAttributesRoute })),
);
const AdminOrdersRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminOrdersRoute })),
);
const AdminOrderDetailRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminOrderDetailRoute })),
);
const AdminInwardRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminInwardRoute })),
);
const AdminInventoryRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminInventoryRoute })),
);
const AdminVouchersRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminVouchersRoute })),
);
const AdminSuppliersRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminSuppliersRoute })),
);
const AdminCustomersRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminCustomersRoute })),
);
const AdminCustomerDetailRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminCustomerDetailRoute })),
);
const AdminStaffRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminStaffRoute })),
);
const AdminRolesRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminRolesRoute })),
);
const AdminAuditRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminAuditRoute })),
);
const AdminReportsRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminReportsRoute })),
);
const AdminContentRoute = lazy(() =>
  import('./AdminRoutes').then((module) => ({ default: module.AdminContentRoute })),
);

const AdminRoute: React.FC = () => (
  <div className="min-h-screen bg-[#071911] text-[#0B2419]">
    <DirtyFormProvider>
      <AdminLayout />
    </DirtyFormProvider>
  </div>
);

const AdminLoginRoute: React.FC = () => (
  <div className="min-h-screen bg-[#071A12]">
    <AuthPage adminOnly />
  </div>
);

export const AppRoutes: React.FC = () => (
  <Suspense fallback={<RouteFallback />}>
    <Routes>
      <Route element={<StorefrontLayout />}>
        <Route path={APP_PATHS.home} element={<HomePage />} />
        <Route path={APP_PATHS.catalog} element={<CatalogPage />} />
        <Route path={APP_PATHS.categoryProducts} element={<CategoryProductsPage />} />
        <Route path={APP_PATHS.productDetail} element={<ProductDetailPage />} />
        <Route path={APP_PATHS.about} element={<AboutPage />} />
        <Route path={APP_PATHS.policy} element={<PolicyPage />} />
        <Route path={APP_PATHS.auth} element={<AuthPage />} />
        <Route path="/account-recovery" element={<AccountRecoveryPage />} />

        <Route
          path={APP_PATHS.checkout}
          element={
            <RequireAuthenticated>
              <CheckoutPage />
            </RequireAuthenticated>
          }
        />
        <Route
          path={APP_PATHS.checkoutSuccessDetail}
          element={
            <RequireAuthenticated>
              <OrderSuccessPage />
            </RequireAuthenticated>
          }
        />
        <Route
          path={APP_PATHS.checkoutSuccess}
          element={<Navigate to={APP_PATHS.myOrders} replace />}
        />
        <Route
          path={APP_PATHS.myOrders}
          element={
            <RequireAuthenticated>
              <MyOrdersPage />
            </RequireAuthenticated>
          }
        />
        <Route
          path={APP_PATHS.orderDetail}
          element={
            <RequireAuthenticated>
              <OrderDetailPage />
            </RequireAuthenticated>
          }
        />
        <Route
          path={APP_PATHS.profile}
          element={
            <RequireAuthenticated>
              <ProfilePage />
            </RequireAuthenticated>
          }
        />

        <Route path={APP_PATHS.showrooms} element={<Navigate to={APP_PATHS.home} replace />} />
      </Route>

      <Route path={APP_PATHS.adminLogin} element={<AdminLoginRoute />} />
      <Route
        path={APP_PATHS.adminRoot}
        element={
          <RequireAdmin>
            <AdminRoute />
          </RequireAdmin>
        }
      >
        <Route index element={<Navigate to={APP_PATHS.admin} replace />} />
        <Route path={toAdminChildPath(ADMIN_PATHS.dashboard)} element={<AdminDashboardRoute />} />
        <Route path={toAdminChildPath(ADMIN_PATHS.products)} element={<AdminProductsRoute />} />
        <Route
          path={toAdminChildPath(ADMIN_PRODUCT_CREATE_PATH)}
          element={<AdminProductCreateRoute />}
        />
        <Route
          path={toAdminChildPath(ADMIN_DETAIL_PATHS.product)}
          element={<AdminProductDetailRoute />}
        />
        <Route path={toAdminChildPath(ADMIN_PATHS.categories)} element={<AdminCategoriesRoute />} />
        <Route path={toAdminChildPath(ADMIN_PATHS.brands)} element={<AdminBrandsRoute />} />
        <Route path={toAdminChildPath(ADMIN_PATHS.attributes)} element={<AdminAttributesRoute />} />
        <Route
          path={toAdminChildPath(ADMIN_PATHS.sizes)}
          element={<Navigate to={ADMIN_PATHS.attributes} replace />}
        />
        <Route
          path={toAdminChildPath(ADMIN_PATHS.colors)}
          element={<Navigate to={ADMIN_PATHS.attributes} replace />}
        />
        <Route path={toAdminChildPath(ADMIN_PATHS.orders)} element={<AdminOrdersRoute />} />
        <Route
          path={toAdminChildPath(ADMIN_DETAIL_PATHS.order)}
          element={<AdminOrderDetailRoute />}
        />
        <Route path={toAdminChildPath(ADMIN_PATHS.inward)} element={<AdminInwardRoute />} />
        <Route path={toAdminChildPath(ADMIN_PATHS.inventory)} element={<AdminInventoryRoute />} />
        <Route path={toAdminChildPath(ADMIN_PATHS.history)} element={<AdminInventoryRoute />} />
        <Route path={toAdminChildPath(ADMIN_PATHS.suppliers)} element={<AdminSuppliersRoute />} />
        <Route path={toAdminChildPath(ADMIN_PATHS.customers)} element={<AdminCustomersRoute />} />
        <Route
          path={toAdminChildPath(ADMIN_DETAIL_PATHS.customer)}
          element={<AdminCustomerDetailRoute />}
        />
        <Route path={toAdminChildPath(ADMIN_PATHS.staff)} element={<AdminStaffRoute />} />
        <Route path={toAdminChildPath(ADMIN_PATHS.roles)} element={<AdminRolesRoute />} />
        <Route path={toAdminChildPath(ADMIN_PATHS.audit)} element={<AdminAuditRoute />} />
        <Route path={toAdminChildPath(ADMIN_PATHS.reports)} element={<AdminReportsRoute />} />
        <Route path={toAdminChildPath(ADMIN_PATHS.content)} element={<AdminContentRoute />} />

        <Route path="products/detail" element={<Navigate to={ADMIN_PATHS.products} replace />} />
        <Route path="orders/detail" element={<Navigate to={ADMIN_PATHS.orders} replace />} />
        <Route path="orders/tailoring" element={<Navigate to={ADMIN_PATHS.orders} replace />} />
        <Route path="customers/detail" element={<Navigate to={ADMIN_PATHS.customers} replace />} />
        <Route path="vouchers" element={<AdminVouchersRoute />} />
        <Route path="settings" element={<Navigate to={ADMIN_PATHS.content} replace />} />
        <Route path="*" element={<Navigate to={APP_PATHS.admin} replace />} />
      </Route>

      <Route path="*" element={<Navigate to={APP_PATHS.home} replace />} />
    </Routes>
  </Suspense>
);

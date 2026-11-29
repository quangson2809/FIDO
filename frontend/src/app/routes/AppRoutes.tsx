import { DirtyFormProvider } from '../../shared/admin/DirtyFormProvider';
import React, { Suspense, lazy, type ReactNode } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from '../../components/Footer';
import { Header } from '../../components/Header';
import { useAuthSession } from '../../features/auth/session/useAuthSession';
import { QueryFeedback } from '../../shared/components/QueryFeedback';
import { ADMIN_PRODUCT_CREATE_PATH, ADMIN_DETAIL_PATHS, ADMIN_PATHS, APP_PATHS, toAdminChildPath } from '../../routes/paths';

const AccountRecoveryScreen = lazy(() => import('../../screens/AccountRecoveryScreen').then(module => ({ default: module.AccountRecoveryScreen })));

const HomeScreen = lazy(() =>
  import('../../screens/HomeScreen').then((module) => ({ default: module.HomeScreen })),
);
const CatalogScreen = lazy(() =>
  import('../../screens/CatalogScreen').then((module) => ({ default: module.CatalogScreen })),
);
const CategoryProductsScreen = lazy(() =>
  import('../../screens/CategoryProductsScreen').then((module) => ({
    default: module.CategoryProductsScreen,
  })),
);
const ProductDetailScreen = lazy(() =>
  import('../../screens/ProductDetailScreen').then((module) => ({
    default: module.ProductDetailScreen,
  })),
);
const CheckoutScreen = lazy(() =>
  import('../../screens/CheckoutScreen').then((module) => ({ default: module.CheckoutScreen })),
);
const OrderSuccessScreen = lazy(() =>
  import('../../screens/OrderSuccessScreen').then((module) => ({
    default: module.OrderSuccessScreen,
  })),
);
const OrderDetailScreen = lazy(() =>
  import('../../screens/OrderDetailScreen').then((module) => ({
    default: module.OrderDetailScreen,
  })),
);
const MyOrdersScreen = lazy(() =>
  import('../../screens/MyOrdersScreen').then((module) => ({ default: module.MyOrdersScreen })),
);
const AboutScreen = lazy(() =>
  import('../../screens/AboutScreen').then((module) => ({ default: module.AboutScreen })),
);
const PolicyScreen = lazy(() =>
  import('../../screens/PolicyScreen').then((module) => ({ default: module.PolicyScreen })),
);
const AuthScreen = lazy(() =>
  import('../../screens/AuthScreen').then((module) => ({ default: module.AuthScreen })),
);
const ProfileScreen = lazy(() =>
  import('../../screens/ProfileScreen').then((module) => ({ default: module.ProfileScreen })),
);
const CartDrawer = lazy(() =>
  import('../../screens/CartDrawer').then((module) => ({ default: module.CartDrawer })),
);
const AdminScreen = lazy(() =>
  import('../../screens/AdminScreen').then((module) => ({ default: module.AdminScreen })),
);

const AdminDashboardRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminDashboardRoute })),
);
const AdminProductsRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminProductsRoute })),
);
const AdminProductCreateRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminProductCreateRoute })),
);
const AdminProductDetailRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminProductDetailRoute })),
);
const AdminCategoriesRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminCategoriesRoute })),
);
const AdminBrandsRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminBrandsRoute })),
);
const AdminAttributesRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminAttributesRoute })),
);
const AdminOrdersRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminOrdersRoute })),
);
const AdminOrderDetailRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminOrderDetailRoute })),
);
const AdminInwardRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminInwardRoute })),
);
const AdminInventoryRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminInventoryRoute })),
);
const AdminVouchersRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminVouchersRoute })),
);
const AdminSuppliersRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminSuppliersRoute })),
);
const AdminCustomersRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminCustomersRoute })),
);
const AdminCustomerDetailRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminCustomerDetailRoute })),
);
const AdminStaffRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminStaffRoute })),
);
const AdminRolesRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminRolesRoute })),
);
const AdminAuditRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminAuditRoute })),
);
const AdminReportsRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminReportsRoute })),
);
const AdminContentRoute = lazy(() =>
  import('./AdminRouteElements').then((module) => ({ default: module.AdminContentRoute })),
);

export const RouteFallback = () => (
  <div className="flex min-h-[40vh] items-center justify-center bg-[#FAF9F5] text-sm text-[#687069]">
    Đang tải giao diện...
  </div>
);

const StorefrontLayout: React.FC = () => (
  <div className="storefront flex min-h-screen flex-col bg-[#FAF9F5] text-[#0B2419]">
    <a href="#storefront-main" className="sr-only focus:not-sr-only focus:bg-white focus:p-4">
      Đến nội dung chính
    </a>
    <Header />
    <main id="storefront-main" tabIndex={-1} className="flex-1 pb-8">
      <Outlet />
    </main>
    <CartDrawer />
    <Footer />
  </div>
);

const RequireAuthenticated: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { status, sessionError, refreshProfile, isAuthenticated } = useAuthSession();
  const location = useLocation();

  if (status === 'checking')
    return sessionError ? (
      <div className="mx-auto max-w-xl p-6">
        <QueryFeedback variant="storefront"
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

const RequireAdmin: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { status, sessionError, refreshProfile, isAuthenticated, isAdmin } = useAuthSession();

  if (status === 'checking') {
    if (sessionError)
      return (
        <div className="mx-auto max-w-xl p-6">
          <QueryFeedback variant="storefront"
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

const AdminRoute: React.FC = () => (
  <div className="min-h-screen bg-[#071911] text-[#0B2419]">
    <DirtyFormProvider>
      <AdminScreen />
    </DirtyFormProvider>
  </div>
);

const AdminLoginRoute: React.FC = () => (
  <div className="min-h-screen bg-[#071A12]">
    <AuthScreen adminOnly />
  </div>
);

export const AppRoutes: React.FC = () => (
  <Suspense fallback={<RouteFallback />}>
    <Routes>
      <Route element={<StorefrontLayout />}>
        <Route path={APP_PATHS.home} element={<HomeScreen />} />
        <Route path={APP_PATHS.catalog} element={<CatalogScreen />} />
        <Route path={APP_PATHS.categoryProducts} element={<CategoryProductsScreen />} />
        <Route path={APP_PATHS.productDetail} element={<ProductDetailScreen />} />
        <Route path={APP_PATHS.about} element={<AboutScreen />} />
        <Route path={APP_PATHS.policy} element={<PolicyScreen />} />
        <Route path={APP_PATHS.auth} element={<AuthScreen />} />
        <Route path="/account-recovery" element={<AccountRecoveryScreen />} />

        <Route
          path={APP_PATHS.checkout}
          element={
            <RequireAuthenticated>
              <CheckoutScreen />
            </RequireAuthenticated>
          }
        />
        <Route
          path={APP_PATHS.checkoutSuccessDetail}
          element={
            <RequireAuthenticated>
              <OrderSuccessScreen />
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
              <MyOrdersScreen />
            </RequireAuthenticated>
          }
        />
        <Route
          path={APP_PATHS.orderDetail}
          element={
            <RequireAuthenticated>
              <OrderDetailScreen />
            </RequireAuthenticated>
          }
        />
        <Route
          path={APP_PATHS.profile}
          element={
            <RequireAuthenticated>
              <ProfileScreen />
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
        <Route path={toAdminChildPath(ADMIN_PRODUCT_CREATE_PATH)} element={<AdminProductCreateRoute />} />
        <Route
          path={toAdminChildPath(ADMIN_DETAIL_PATHS.product)}
          element={<AdminProductDetailRoute />}
        />
        <Route path={toAdminChildPath(ADMIN_PATHS.categories)} element={<AdminCategoriesRoute />} />
        <Route path={toAdminChildPath(ADMIN_PATHS.brands)} element={<AdminBrandsRoute />} />
        <Route
          path={toAdminChildPath(ADMIN_PATHS.attributes)}
          element={<AdminAttributesRoute />}
        />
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

import React, { useContext } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogoutButton } from '../../../features/auth/components/LogoutButton';
import {
  canAccessAdminModule,
  canWriteAdminModule,
} from '../../../features/auth/model/adminAccessPolicy';
import { useAuthSession } from '../../../features/auth/session/useAuthSession';
import { AdminIcon } from '../../../shared/components/AdminIcon';
import { DirtyFormContext } from '../../../shared/forms/dirtyFormContext';
import {
  ADMIN_PATHS,
  APP_PATHS,
  getAdminPath,
  resolveAdminRoute,
} from '../../../shared/navigation/paths';
import '../../../shared/styles/admin.css';
import { Button } from '../../../shared/ui/button';
import { NativeSelect } from '../../../shared/ui/native-select';
import { navItems } from './adminNavigation';
import { AdminSidebar } from './AdminSidebar';

export const AdminLayout: React.FC = () => {
  const dirtyForms = useContext(DirtyFormContext);
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, permissionCodes } = useAuthSession();
  const route = resolveAdminRoute(location.pathname);

  const activeMenu = (() => {
    if (route.menuKey === 'product-detail') return 'products';
    if (route.menuKey === 'order-detail') return 'orders';
    if (route.menuKey === 'customer-detail') return 'customers';
    if (route.menuKey === 'history') return 'inventory';
    if (route.menuKey === 'settings') return 'content';
    return route.menuKey;
  })();

  const visibleNavItems = navItems.filter((item) =>
    canAccessAdminModule(item.key, profile, permissionCodes),
  );
  const activeNavItem = visibleNavItems.find((item) => item.key === activeMenu);
  const navigateAdmin = (key: string) => navigate(getAdminPath(key));

  return (
    <div className="admin-ui min-h-screen bg-[#F6F7F2] text-[#191C19]">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:p-3"
      >
        Đến nội dung chính
      </a>
      <AdminSidebar visibleNavItems={visibleNavItems} activeMenu={activeMenu} />

      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-[#E2E5DE] bg-white/95 backdrop-blur">
          <div className="flex min-h-16 items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="hidden h-9 w-9 items-center justify-center rounded-full bg-[#FFFDF5] text-[#0B2419] ring-1 ring-[#E8E9E3] sm:flex">
                <AdminIcon name={activeNavItem?.icon ?? 'admin_panel_settings'} />
              </span>
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#687069]">
                  Hệ thống quản trị
                </p>
                <h2 className="truncate font-serif text-lg text-[#0B2419]">{route.breadcrumb}</h2>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <LogoutButton admin beforeLogout={dirtyForms.confirmDiscard} />
              <Button asChild variant="secondary">
                <Link to={APP_PATHS.home} aria-label="Về cửa hàng">
                  <AdminIcon name="storefront" />
                  <span className="hidden sm:inline">Cửa hàng</span>
                </Link>
              </Button>
            </div>
          </div>
          <div className="border-t border-[#E8E9E3] bg-[#FFFDF5] px-4 py-2 lg:hidden">
            <NativeSelect
              variant="plain"
              aria-label="Điều hướng quản trị"
              value={activeMenu}
              onChange={(event) => navigateAdmin(event.target.value)}
              className="w-full border border-[#D9DDD6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B2419]"
            >
              {visibleNavItems.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.group} · {item.label}
                </option>
              ))}
            </NativeSelect>
          </div>
        </header>

        <main id="admin-main" tabIndex={-1} className="min-h-[calc(100vh-64px)] p-4 sm:p-6 lg:p-8">
          {activeNavItem ? (
            <>
              {route.menuKey !== 'dashboard' && (
                <nav
                  aria-label="Vị trí trong trang quản trị"
                  className="mb-5 flex flex-wrap items-center gap-2 text-xs text-[#59665e]"
                >
                  <Link to={ADMIN_PATHS.dashboard} className="underline underline-offset-4">
                    Tổng quan
                  </Link>
                  <span aria-hidden="true">/</span>
                  <span aria-current="page">{route.breadcrumb}</span>
                </nav>
              )}
              {[
                'products',
                'categories',
                'brands',
                'attributes',
                'inventory',
                'inward',
                'suppliers',
                'content',
              ].includes(activeNavItem.key) &&
                !canWriteAdminModule(activeNavItem.key, profile, permissionCodes) && (
                  <p className="admin-read-only mb-5">
                    Chế độ chỉ đọc — tài khoản chưa có quyền thay đổi dữ liệu mục này.
                  </p>
                )}
              <Outlet />
            </>
          ) : (
            <section role="alert" className="admin-state">
              <h1>Không có quyền truy cập</h1>
              <p>Tài khoản của bạn chưa được cấp quyền xem mục này.</p>
              <Button asChild variant="secondary">
                <Link to={ADMIN_PATHS.dashboard} className="mt-3">
                  Về tổng quan
                </Link>
              </Button>
            </section>
          )}
        </main>
      </div>
    </div>
  );
};

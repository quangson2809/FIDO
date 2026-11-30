import React from 'react';
import { Link } from 'react-router-dom';

import { APP_PATHS } from '../../../shared/navigation/paths';
import { supportContact } from '../../../features/content/model/supportContact';
import { useAuthSession } from '../../../features/auth/session/useAuthSession';

export const StorefrontFooter: React.FC = () => {
  const { isAuthenticated } = useAuthSession();

  return (
    <footer className="border-t border-[#164E35] bg-forest-deep text-on-dark-muted">
      <div className="mx-auto max-w-7xl px-6 pb-10 pt-14 lg:px-8">
        <div className="grid grid-cols-1 gap-10 border-b border-white/10 pb-12 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black tracking-[0.16em] text-white">FIDO</span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#E5C358]" />
              <span className="text-small font-semibold uppercase tracking-[0.18em] text-[#E5C358]">
                Fashion
              </span>
            </div>
            <p className="mt-3 text-xs font-medium tracking-wide text-[#E5C358]">
              Fit • Innovate • Devote • Open
            </p>
            <p className="mt-4 max-w-xs text-xs leading-6 text-on-dark-muted">
              Khám phá trang phục FIDO với phom dáng, màu sắc và chất liệu phù hợp phong cách của
              bạn.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-white">Khám phá</h4>
            <div className="mt-4 flex flex-col items-start gap-2.5 text-xs text-on-dark-muted">
              <Link to={APP_PATHS.home} className="transition-colors hover:text-white">
                Trang chủ
              </Link>
              <Link
                to={APP_PATHS.about}
                onClick={() => window.scrollTo(0, 0)}
                className="transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                Về FIDO
              </Link>
              <Link to={APP_PATHS.catalog} className="transition-colors hover:text-white">
                Sản phẩm
              </Link>
              <Link to={APP_PATHS.policy} className="transition-colors hover:text-white">
                Chính sách
              </Link>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-white">Tài khoản</h4>
            <div className="mt-4 flex flex-col items-start gap-2.5 text-xs text-on-dark-muted">
              <Link to={APP_PATHS.profile} className="transition-colors hover:text-white">
                Hồ sơ
              </Link>
              <Link to={APP_PATHS.myOrders} className="transition-colors hover:text-white">
                Đơn hàng của tôi
              </Link>
              {!isAuthenticated && (
                <Link to={APP_PATHS.auth} className="transition-colors hover:text-white">
                  Đăng nhập / đăng ký
                </Link>
              )}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-white">
              Chăm sóc khách hàng
            </h4>
            {(supportContact.email || supportContact.hotline) && (
              <dl className="mt-4 space-y-4 text-sm text-on-dark-muted">
                {supportContact.email && (
                  <div>
                    <dt className="text-xs text-on-dark-muted">Email</dt>
                    <dd className="mt-1 break-all">
                      <a
                        className="inline-flex min-h-11 items-center underline"
                        href={`mailto:${supportContact.email}`}
                      >
                        {supportContact.email}
                      </a>
                    </dd>
                  </div>
                )}
                {supportContact.hotline && (
                  <div>
                    <dt className="text-xs text-on-dark-muted">Đường dây hỗ trợ</dt>
                    <dd className="mt-1">
                      <a
                        className="inline-flex min-h-11 items-center underline"
                        href={`tel:${supportContact.hotline.replace(/[\s().-]/g, '')}`}
                      >
                        {supportContact.hotline}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            )}
            <Link
              to="/policies"
              className="mt-4 inline-flex min-h-11 items-center text-sm underline"
            >
              Chính sách mua hàng & sau bán
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-6 text-small text-on-dark-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 FIDO Fashion. Bảo lưu mọi quyền.</p>
          <p className="uppercase tracking-[0.16em]">Thời trang may sẵn • COD</p>
        </div>
      </div>
    </footer>
  );
};

import { Link } from 'react-router-dom';
import { AdminIcon } from '@/shared/components/AdminIcon';
import { ADMIN_PATHS, APP_PATHS, getAdminPath } from '@/shared/navigation/paths';
import { groups, type NavItem } from './adminNavigation';

export function AdminSidebar({
  visibleNavItems,
  activeMenu,
}: {
  visibleNavItems: NavItem[];
  activeMenu: string;
}) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 overflow-y-auto border-r border-white/10 bg-[#071A12] text-white lg:flex lg:flex-col">
      <div className="border-b border-white/10 px-5 py-6">
        <Link to={ADMIN_PATHS.dashboard} className="flex items-center gap-3 text-left">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E8C75B] text-[#071A12]">
            <AdminIcon name="storefront" />
          </span>
          <div>
            <p className="text-xl font-black tracking-[0.18em] text-white">FIDO</p>
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#E8C75B]">
              Quản trị cửa hàng
            </p>
          </div>
        </Link>
      </div>

      <nav aria-label="Menu quản trị" className="flex-1 px-3 py-4">
        {groups.map((group) => {
          const groupItems = visibleNavItems.filter((item) => item.group === group);
          if (groupItems.length === 0) return null;
          return (
            <div key={group} className="mb-5 last:mb-0">
              <p className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.2em] text-white/35">
                {group}
              </p>
              <div className="space-y-1">
                {groupItems.map((item) => {
                  const active = activeMenu === item.key;
                  return (
                    <Link
                      key={item.key}
                      to={getAdminPath(item.key)}
                      aria-current={active ? 'page' : undefined}
                      className={`group flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition ${active ? 'bg-[#E8C75B] text-[#071A12] shadow-sm' : 'text-white/70 hover:bg-white/8 hover:text-white'}`}
                    >
                      <span className="flex items-center gap-3">
                        <AdminIcon name={item.icon} />
                        {item.label}
                      </span>
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-[#071A12]" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <Link
          to={APP_PATHS.home}
          className="flex w-full items-center justify-between border border-white/15 bg-white/5 px-3 py-3 text-xs font-bold uppercase tracking-wider text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          <span className="flex items-center gap-2">
            <AdminIcon name="arrow_back" />
            Về cửa hàng
          </span>
          <AdminIcon name="open_in_new" />
        </Link>
      </div>
    </aside>
  );
}

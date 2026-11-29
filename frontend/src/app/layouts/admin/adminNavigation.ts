import type { AdminModuleKey } from '@/features/auth/model/adminAccessPolicy';

export interface NavItem {
  key: AdminModuleKey;
  label: string;
  icon: string;
  group: 'Vận hành' | 'Sản phẩm' | 'Kho' | 'Tài khoản' | 'Hệ thống';
}

export const navItems: NavItem[] = [
  { key: 'dashboard', label: 'Tổng quan', icon: 'dashboard', group: 'Vận hành' },
  { key: 'orders', label: 'Đơn hàng', icon: 'receipt_long', group: 'Vận hành' },
  { key: 'products', label: 'Sản phẩm', icon: 'styler', group: 'Sản phẩm' },
  { key: 'categories', label: 'Danh mục', icon: 'category', group: 'Sản phẩm' },
  { key: 'brands', label: 'Thương hiệu', icon: 'verified', group: 'Sản phẩm' },
  { key: 'attributes', label: 'Thuộc tính', icon: 'tune', group: 'Sản phẩm' },
  { key: 'inventory', label: 'Tồn kho', icon: 'inventory_2', group: 'Kho' },
  { key: 'inward', label: 'Phiếu nhập', icon: 'move_to_inbox', group: 'Kho' },
  { key: 'suppliers', label: 'Nhà cung cấp', icon: 'local_shipping', group: 'Kho' },
  { key: 'customers', label: 'Khách hàng', icon: 'groups', group: 'Tài khoản' },
  { key: 'staff', label: 'Nhân viên', icon: 'badge', group: 'Tài khoản' },
  { key: 'roles', label: 'Vai trò & quyền', icon: 'admin_panel_settings', group: 'Tài khoản' },
  { key: 'audit', label: 'Nhật ký thao tác', icon: 'history', group: 'Hệ thống' },
  { key: 'reports', label: 'Báo cáo', icon: 'monitoring', group: 'Hệ thống' },
  { key: 'vouchers', label: 'Mã giảm giá', icon: 'sell', group: 'Vận hành' },
  { key: 'content', label: 'Nội dung', icon: 'article', group: 'Hệ thống' },
];

export const groups: NavItem['group'][] = ['Vận hành', 'Sản phẩm', 'Kho', 'Tài khoản', 'Hệ thống'];

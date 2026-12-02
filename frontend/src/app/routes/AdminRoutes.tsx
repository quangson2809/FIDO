import { lazy } from 'react';
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  canAccessAdminModule,
  canWriteAdminModule,
  type AdminModuleKey,
} from '../../features/auth/model/adminAccessPolicy';
import { useAuthSession } from '../../features/auth/session/useAuthSession';
import { useToast } from '../../shared/components/toast/useToast';
import {
  ADMIN_PATHS,
  adminProductCreatePath,
  adminProductDetailPath,
  getAdminPath,
} from '../../shared/navigation/paths';
const AdminProductCreatePage = lazy(() =>
  import('@/features/catalog/pages/AdminProductCreatePage').then((module) => ({
    default: module.AdminProductCreatePage,
  })),
);
const AdminVouchersPage = lazy(() =>
  import('../../features/promotion/pages/AdminVouchersPage').then((module) => ({
    default: module.AdminVouchersPage,
  })),
);
const AdminAuditPage = lazy(() =>
  import('../../features/adminAccess/pages/AdminAuditPage').then((module) => ({
    default: module.AdminAuditPage,
  })),
);
const AdminCatalogMetadataPage = lazy(() =>
  import('../../features/catalog/pages/AdminCatalogMetadataPage').then((module) => ({
    default: module.AdminCatalogMetadataPage,
  })),
);
const AdminAttributesPage = lazy(() =>
  import('../../features/catalog/pages/AdminAttributesPage').then((module) => ({
    default: module.AdminAttributesPage,
  })),
);
const AdminCustomersPage = lazy(() =>
  import('../../features/adminAccess/pages/AdminCustomersPage').then((module) => ({
    default: module.AdminCustomersPage,
  })),
);
const AdminDashboardPage = lazy(() =>
  import('../../features/dashboard/pages/AdminDashboardPage').then((module) => ({
    default: module.AdminDashboardPage,
  })),
);
const AdminInventoryPage = lazy(() =>
  import('../../features/inventory/pages/AdminInventoryPage').then((module) => ({
    default: module.AdminInventoryPage,
  })),
);
const AdminInwardPage = lazy(() =>
  import('../../features/inventory/pages/AdminInwardPage').then((module) => ({
    default: module.AdminInwardPage,
  })),
);
const AdminOrderDetailPage = lazy(() =>
  import('../../features/orders/pages/AdminOrderDetailPage').then((module) => ({
    default: module.AdminOrderDetailPage,
  })),
);
const AdminOrdersPage = lazy(() =>
  import('../../features/orders/pages/AdminOrdersPage').then((module) => ({
    default: module.AdminOrdersPage,
  })),
);
const AdminProductDetailPage = lazy(() =>
  import('../../features/catalog/pages/AdminProductDetailPage').then((module) => ({
    default: module.AdminProductDetailPage,
  })),
);
const AdminProductsPage = lazy(() =>
  import('../../features/catalog/pages/AdminProductsPage').then((module) => ({
    default: module.AdminProductsPage,
  })),
);
const AdminReportsPage = lazy(() =>
  import('../../features/report/pages/AdminReportsPage').then((module) => ({
    default: module.AdminReportsPage,
  })),
);
const AdminRolesPage = lazy(() =>
  import('../../features/adminAccess/pages/AdminRolesPage').then((module) => ({
    default: module.AdminRolesPage,
  })),
);
const AdminContentPage = lazy(() =>
  import('../../features/content/pages/AdminContentPage').then((module) => ({
    default: module.AdminContentPage,
  })),
);
const AdminStaffPage = lazy(() =>
  import('../../features/adminAccess/pages/AdminStaffPage').then((module) => ({
    default: module.AdminStaffPage,
  })),
);
const AdminSuppliersPage = lazy(() =>
  import('../../features/inventory/pages/AdminSuppliersPage').then((module) => ({
    default: module.AdminSuppliersPage,
  })),
);

const positiveInteger = (value: string | undefined): number | null => {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const useAdminRouteDeps = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const navigateTab = (key: string) => navigate(getAdminPath(key));
  return { navigate, navigateTab, showToast };
};

const useAdminWriteAccess = (moduleKey: AdminModuleKey): boolean => {
  const { profile, permissionCodes } = useAuthSession();
  return canWriteAdminModule(moduleKey, profile, permissionCodes);
};

const dashboardModuleKeys: readonly AdminModuleKey[] = [
  'vouchers',
  'categories',
  'brands',
  'attributes',
  'suppliers',
  'roles',
  'content',
  'orders',
  'products',
  'inventory',
  'inward',
  'customers',
  'staff',
  'audit',
  'reports',
];

export const AdminDashboardRoute = () => {
  const { navigateTab } = useAdminRouteDeps();
  const { profile, permissionCodes } = useAuthSession();
  const visibleModuleKeys = dashboardModuleKeys.filter((moduleKey) =>
    canAccessAdminModule(moduleKey, profile, permissionCodes),
  );

  return <AdminDashboardPage onNavigateTab={navigateTab} visibleModuleKeys={visibleModuleKeys} />;
};

export const AdminProductsRoute = () => {
  const { navigate, navigateTab } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('products');
  const [searchParams] = useSearchParams();
  const { state } = useLocation();
  const parentId = positiveInteger(searchParams.get('parent_product_id') ?? undefined);
  const openProduct = (productId: string) =>
    navigate(`/admin/products/${encodeURIComponent(productId)}`);
  const editProduct = (productId: string) =>
    navigate(`/admin/products/${encodeURIComponent(productId)}?edit=1`);

  if (parentId !== null && canWrite)
    return <Navigate to={adminProductCreatePath(parentId)} replace />;

  return (
    <AdminProductsPage
      lastCreatedId={typeof state?.createdProductId === 'number' ? state.createdProductId : null}
      onSelectProduct={openProduct}
      onEditProduct={editProduct}
      onNavigateTab={navigateTab}
      canWrite={canWrite}
    />
  );
};

export const AdminProductCreateRoute = () => {
  const { profile, permissionCodes } = useAuthSession();
  const [searchParams] = useSearchParams();
  const parentId = positiveInteger(searchParams.get('parent_product_id') ?? undefined);
  const { navigate, showToast } = useAdminRouteDeps();

  if (!canWriteAdminModule('products', profile, permissionCodes)) {
    return <Navigate to={ADMIN_PATHS.products} replace />;
  }

  return (
    <AdminProductCreatePage
      key={parentId ?? 'independent'}
      initialParentId={parentId}
      canReceiveStock={
        canAccessAdminModule('inventory', profile, permissionCodes) &&
        canWriteAdminModule('inventory', profile, permissionCodes)
      }
      onClose={(id) =>
        navigate(ADMIN_PATHS.products, {
          replace: true,
          state: id ? { createdProductId: id } : undefined,
        })
      }
      onOpen={(id) => navigate(adminProductDetailPath(id))}
      showToast={showToast}
    />
  );
};

export const AdminProductDetailRoute = () => {
  const { productId } = useParams<{ productId: string }>();
  const [searchParams] = useSearchParams();
  const parsedProductId = positiveInteger(productId);
  const { navigate, navigateTab, showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('products');

  if (!parsedProductId) return <Navigate to="/admin/products" replace />;

  return (
    <AdminProductDetailPage
      key={parsedProductId}
      productId={parsedProductId}
      startEditing={searchParams.get('edit') === '1'}
      onCreateChild={(id) => navigate(adminProductCreatePath(id))}
      onNavigateTab={navigateTab}
      showToast={showToast}
      canWrite={canWrite}
    />
  );
};

const AdminCatalogMetaRoute = ({ tab }: { tab: 'categories' | 'brands' }) => {
  const { navigateTab, showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess(tab);
  return (
    <AdminCatalogMetadataPage
      key={tab}
      activeTab={tab}
      onNavigateTab={navigateTab}
      showToast={showToast}
      canWrite={canWrite}
    />
  );
};

export const AdminCategoriesRoute = () => <AdminCatalogMetaRoute tab="categories" />;
export const AdminBrandsRoute = () => <AdminCatalogMetaRoute tab="brands" />;

export const AdminAttributesRoute = () => {
  const { showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('attributes');
  return <AdminAttributesPage showToast={showToast} canWrite={canWrite} />;
};

export const AdminOrdersRoute = () => {
  const { navigate } = useAdminRouteDeps();
  return <AdminOrdersPage onSelectOrder={(orderId) => navigate(`/admin/orders/${orderId}`)} />;
};

export const AdminOrderDetailRoute = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const parsedOrderId = positiveInteger(orderId);
  const { navigate } = useAdminRouteDeps();

  if (!parsedOrderId) return <Navigate to="/admin/orders" replace />;
  return (
    <AdminOrderDetailPage
      key={parsedOrderId}
      orderId={parsedOrderId}
      onBack={() => navigate('/admin/orders')}
    />
  );
};

export const AdminInwardRoute = () => {
  const { navigateTab, showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('inward');
  return <AdminInwardPage showToast={showToast} onNavigateTab={navigateTab} canWrite={canWrite} />;
};

export const AdminInventoryRoute = () => {
  const { showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('inventory');
  return <AdminInventoryPage showToast={showToast} canWrite={canWrite} />;
};

export const AdminSuppliersRoute = () => {
  const { navigateTab, showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('suppliers');
  return (
    <AdminSuppliersPage showToast={showToast} onNavigateTab={navigateTab} canWrite={canWrite} />
  );
};

export const AdminCustomersRoute = () => {
  const { navigate, showToast } = useAdminRouteDeps();
  return (
    <AdminCustomersPage
      onSelectCustomer={(customerId) => navigate(`/admin/customers/${customerId}`)}
      onCloseDetail={() => navigate('/admin/customers')}
      showToast={showToast}
    />
  );
};

export const AdminCustomerDetailRoute = () => {
  const { customerId } = useParams<{ customerId: string }>();
  const parsedCustomerId = positiveInteger(customerId);
  const { navigate, showToast } = useAdminRouteDeps();

  if (!parsedCustomerId) return <Navigate to="/admin/customers" replace />;

  return (
    <AdminCustomersPage
      initialCustomerId={parsedCustomerId}
      onSelectCustomer={(nextCustomerId) => navigate(`/admin/customers/${nextCustomerId}`)}
      onCloseDetail={() => navigate('/admin/customers')}
      showToast={showToast}
    />
  );
};

export const AdminStaffRoute = () => {
  const { showToast } = useAdminRouteDeps();
  return <AdminStaffPage showToast={showToast} />;
};

export const AdminRolesRoute = () => {
  const { showToast } = useAdminRouteDeps();
  return <AdminRolesPage showToast={showToast} />;
};

export const AdminAuditRoute = () => {
  const { showToast } = useAdminRouteDeps();
  return <AdminAuditPage showToast={showToast} />;
};

export const AdminReportsRoute = () => <AdminReportsPage />;

export const AdminContentRoute = () => {
  const { showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('content');
  return <AdminContentPage showToast={showToast} canWrite={canWrite} />;
};

export const AdminVouchersRoute = () => {
  const { showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('vouchers');
  return <AdminVouchersPage canWrite={canWrite} showToast={showToast} />;
};

import { useEffect, type ComponentProps } from 'react';
import { AdminVouchersView } from '../../screens/admin/AdminVouchersView';
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useToast } from '../../shared/components/toast/useToast';
import { ADMIN_PATHS, adminProductCreatePath, adminProductDetailPath, getAdminPath } from '../../routes/paths';
import { AdminProductCreateForm } from '../../features/catalog/components/AdminProductCreateForm';
import { adminCatalogMetaService } from '../../features/catalog/api/adminCatalogMetaService';
import { catalogService } from '../../features/catalog/api/service';
import { useRemoteQuery } from '../../shared/hooks/useRemoteQuery';
import { getApiErrorMessage } from '../../services/http/apiError';
import {
  canAccessAdminModule,
  canWriteAdminModule,
  type AdminModuleKey,
} from '../../features/auth/session/adminAccessPolicy';
import { useAuthSession } from '../../features/auth/session/useAuthSession';
import { AdminAuditView } from '../../screens/admin/AdminAuditView';
import { AdminCatalogMetaView } from '../../screens/admin/AdminCatalogMetaView';
import { AdminAttributesView } from '../../screens/admin/AdminAttributesView';
import { AdminCustomersView } from '../../screens/admin/AdminCustomersView';
import { AdminDashboardView } from '../../screens/admin/AdminDashboardView';
import { AdminInventoryView } from '../../screens/admin/AdminInventoryView';
import { AdminInwardView } from '../../screens/admin/AdminInwardView';
import { AdminOrderDetailView } from '../../screens/admin/AdminOrderDetailView';
import { AdminOrdersView } from '../../screens/admin/AdminOrdersView';
import { AdminProductDetailView } from '../../screens/admin/AdminProductDetailView';
import { AdminProductsView } from '../../screens/admin/AdminProductsView';
import { AdminReportsView } from '../../screens/admin/AdminReportsView';
import { AdminRolesView } from '../../screens/admin/AdminRolesView';
import { AdminSettingsView } from '../../screens/admin/AdminSettingsView';
import { AdminStaffView } from '../../screens/admin/AdminStaffView';
import { AdminSuppliersView } from '../../screens/admin/AdminSuppliersView';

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

  return <AdminDashboardView onNavigateTab={navigateTab} visibleModuleKeys={visibleModuleKeys} />;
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

  if (parentId !== null && canWrite) return <Navigate to={adminProductCreatePath(parentId)} replace />;

  return (
    <AdminProductsView
      lastCreatedId={typeof state?.createdProductId === 'number' ? state.createdProductId : null}
      onSelectProduct={openProduct}
      onEditProduct={editProduct}
      onNavigateTab={navigateTab}
      canWrite={canWrite}
    />
  );
};

const loadProductCreateMetadata = () =>
  Promise.all([catalogService.getMeta(), adminCatalogMetaService.getMeta()]);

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
      canReceiveStock={canAccessAdminModule('inventory', profile, permissionCodes) &&
        canWriteAdminModule('inventory', profile, permissionCodes)}
      onClose={(id) => navigate(ADMIN_PATHS.products, {
        replace: true,
        state: id ? { createdProductId: id } : undefined,
      })}
      onOpen={(id) => navigate(adminProductDetailPath(id))}
      showToast={showToast}
    />
  );
};

function AdminProductCreatePage(
  props: Pick<ComponentProps<typeof AdminProductCreateForm>,
    'initialParentId' | 'canReceiveStock' | 'onClose' | 'onOpen' | 'showToast'>,
) {
  const metadata = useRemoteQuery(loadProductCreateMetadata, true);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <AdminProductCreateForm
      {...props}
      catalogMeta={metadata.data?.[0] ?? null}
      adminMeta={metadata.data?.[1] ?? null}
      metaLoading={metadata.loading}
      metaError={metadata.error
        ? getApiErrorMessage(metadata.error, 'Không thể tải danh mục, thương hiệu và thuộc tính.')
        : null}
      onReloadMeta={metadata.reload}
    />
  );
}

export const AdminProductDetailRoute = () => {
  const { productId } = useParams<{ productId: string }>();
  const [searchParams] = useSearchParams();
  const parsedProductId = positiveInteger(productId);
  const { navigate, navigateTab, showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('products');

  if (!parsedProductId) return <Navigate to="/admin/products" replace />;

  return (
    <AdminProductDetailView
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
    <AdminCatalogMetaView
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
  return <AdminAttributesView showToast={showToast} canWrite={canWrite} />;
};

export const AdminOrdersRoute = () => {
  const { navigate } = useAdminRouteDeps();
  return <AdminOrdersView onSelectOrder={(orderId) => navigate(`/admin/orders/${orderId}`)} />;
};

export const AdminOrderDetailRoute = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const parsedOrderId = positiveInteger(orderId);
  const { navigate } = useAdminRouteDeps();

  if (!parsedOrderId) return <Navigate to="/admin/orders" replace />;
  return (
    <AdminOrderDetailView
      key={parsedOrderId}
      orderId={parsedOrderId}
      onBack={() => navigate('/admin/orders')}
    />
  );
};

export const AdminInwardRoute = () => {
  const { navigateTab, showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('inward');
  return <AdminInwardView showToast={showToast} onNavigateTab={navigateTab} canWrite={canWrite} />;
};

export const AdminInventoryRoute = () => {
  const { showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('inventory');
  return <AdminInventoryView showToast={showToast} canWrite={canWrite} />;
};

export const AdminSuppliersRoute = () => {
  const { navigateTab, showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('suppliers');
  return (
    <AdminSuppliersView showToast={showToast} onNavigateTab={navigateTab} canWrite={canWrite} />
  );
};

export const AdminCustomersRoute = () => {
  const { navigate, showToast } = useAdminRouteDeps();
  return (
    <AdminCustomersView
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
    <AdminCustomersView
      initialCustomerId={parsedCustomerId}
      onSelectCustomer={(nextCustomerId) => navigate(`/admin/customers/${nextCustomerId}`)}
      onCloseDetail={() => navigate('/admin/customers')}
      showToast={showToast}
    />
  );
};

export const AdminStaffRoute = () => {
  const { showToast } = useAdminRouteDeps();
  return <AdminStaffView showToast={showToast} />;
};

export const AdminRolesRoute = () => {
  const { showToast } = useAdminRouteDeps();
  return <AdminRolesView showToast={showToast} />;
};

export const AdminAuditRoute = () => {
  const { showToast } = useAdminRouteDeps();
  return <AdminAuditView showToast={showToast} />;
};

export const AdminReportsRoute = () => <AdminReportsView />;

export const AdminContentRoute = () => {
  const { showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('content');
  return <AdminSettingsView showToast={showToast} canWrite={canWrite} />;
};

export const AdminVouchersRoute = () => {
  const { showToast } = useAdminRouteDeps();
  const canWrite = useAdminWriteAccess('vouchers');
  return <AdminVouchersView canWrite={canWrite} showToast={showToast} />;
};

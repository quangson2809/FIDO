import { useEffect, type ComponentProps } from 'react';
import { AdminProductCreateForm } from '../components/admin/AdminProductCreateForm';
import { adminCatalogMetaService } from '../api/adminCatalogMetaApi';
import { catalogService } from '../api/catalogApi';
import { useRemoteQuery } from '@/shared/hooks/useRemoteQuery';
import { getApiErrorMessage } from '@/shared/api/apiError';

const loadProductCreateMetadata = () =>
  Promise.all([catalogService.getMeta(), adminCatalogMetaService.getMeta()]);

export function AdminProductCreatePage(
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

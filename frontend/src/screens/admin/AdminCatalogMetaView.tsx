import { Button } from '../../shared/ui/button';
import { Label } from '../../shared/ui/label';
import { Input } from '../../shared/ui/input';
import { NativeSelect } from '../../shared/ui/native-select';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../shared/ui/table';
import React, { useCallback, useEffect, useState } from 'react';
import { adminCatalogMetaService } from '../../features/catalog/api/adminCatalogMetaService';
import type { AdminCatalogMetaDto } from '../../features/catalog/types';
import { Modal } from '../../shared/components/DialogPanels';
import { getApiErrorMessage } from '../../services/http/apiError';

type Tab = 'categories' | 'brands';

type RenameTarget = { kind: 'categories' | 'brands'; id: number; name: string };

interface Props {
  activeTab: Tab;
  onNavigateTab: (tab: string, breadcrumb: string) => void;
  showToast: (message: string) => void;
  canWrite: boolean;
}

export const AdminCatalogMetaView: React.FC<Props> = ({
  activeTab,
  showToast,
  onNavigateTab,
  canWrite,
}) => {
  const [metadataSearch, setMetadataSearch] = useState('');
  const [categoryLevel, setCategoryLevel] = useState<'all' | 'root' | 'child'>('all');
  const [metadata, setMetadata] = useState<AdminCatalogMetaDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [renameTarget, setRenameTarget] = useState<RenameTarget | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const catalog = await adminCatalogMetaService.getMeta();
      setMetadata(catalog);
      setError(null);
    } catch (failure: unknown) {
      setError(getApiErrorMessage(failure, 'Không thể tải danh mục và thương hiệu.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const resetForm = () => {
    setName('');
    setParentId('');
  };

  const createCurrent = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canWrite || busy || !name.trim()) return;

    setBusy(true);
    setError(null);
    try {
      if (activeTab === 'categories') {
        const parent = parentId.trim() ? Number(parentId) : null;
        if (parent !== null && (!Number.isSafeInteger(parent) || parent <= 0)) {
          throw new Error('Danh mục cha không hợp lệ.');
        }
        await adminCatalogMetaService.createCategory({
          name: name.trim(),
          parent_category_id: parent,
        });
      } else {
        await adminCatalogMetaService.createBrand({ name: name.trim() });
      }

      resetForm();
      await load();
      showToast('Đã cập nhật danh mục và thương hiệu.');
    } catch (failure: unknown) {
      setError(getApiErrorMessage(failure, 'Không thể tạo danh mục hoặc thương hiệu.'));
    } finally {
      setBusy(false);
    }
  };

  const closeRename = () => {
    setRenameTarget(null);
    setError(null);
  };

  const saveRename = async () => {
    if (!canWrite || busy || !renameTarget || !renameValue.trim()) return;
    setBusy(true);
    setError(null);
    try {
      if (renameTarget.kind === 'categories') {
        await adminCatalogMetaService.updateCategory(renameTarget.id, { name: renameValue.trim() });
      } else {
        await adminCatalogMetaService.updateBrand(renameTarget.id, { name: renameValue.trim() });
      }
      setRenameTarget(null);
      setRenameValue('');
      await load();
      showToast('Đã cập nhật tên.');
    } catch (failure: unknown) {
      setError(getApiErrorMessage(failure, 'Không thể cập nhật tên.'));
    } finally {
      setBusy(false);
    }
  };

  const removeMaster = async (kind: 'categories' | 'brands', id: number, label: string) => {
    if (
      !canWrite ||
      busy ||
      !window.confirm(`Xóa ${label}? Chỉ xóa được mục không còn được tham chiếu.`)
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (kind === 'categories') await adminCatalogMetaService.deleteCategory(id);
      else await adminCatalogMetaService.deleteBrand(id);
      await load();
    } catch (failure: unknown) {
      setError(
        getApiErrorMessage(failure, 'Không thể xóa danh mục hoặc thương hiệu đang được sử dụng.'),
      );
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (
    kind: Tab,
    id: number,
    status: 'ACTIVE' | 'INACTIVE',
    label: string,
  ) => {
    if (
      !canWrite ||
      busy ||
      !window.confirm(
        status === 'INACTIVE'
          ? `Ngừng hiển thị và chặn mua mới các sản phẩm thuộc ${label}? Danh mục con cũng bị ảnh hưởng.`
          : `Kích hoạt lại ${label}? Các sản phẩm đáp ứng điều kiện bán sẽ xuất hiện trở lại.`,
      )
    )
      return;
    setBusy(true);
    setError(null);
    try {
      if (kind === 'categories') await adminCatalogMetaService.updateCategory(id, { status });
      else await adminCatalogMetaService.updateBrand(id, { status });
      await load();
      showToast('Đã cập nhật trạng thái hiển thị và bán hàng.');
    } catch (failure: unknown) {
      setError(getApiErrorMessage(failure, 'Không thể cập nhật trạng thái.'));
    } finally {
      setBusy(false);
    }
  };

  const categories = metadata?.categories ?? [];
  const brands = metadata?.brands ?? [];
  const normalizedMetadataSearch = metadataSearch.trim().toLocaleLowerCase();
  const filteredCategories = categories.filter((category) => {
    const matchesSearch = `${category.name} ${category.slug ?? ''}`
      .toLocaleLowerCase()
      .includes(normalizedMetadataSearch);
    const matchesLevel =
      categoryLevel === 'all' ||
      (categoryLevel === 'root'
        ? category.parent_category_id === null
        : category.parent_category_id !== null);
    return matchesSearch && matchesLevel;
  });
  const filteredBrands = brands.filter((brand) =>
    `${brand.name} ${brand.slug ?? ''}`.toLocaleLowerCase().includes(normalizedMetadataSearch),
  );

  if (loading && !metadata) {
    return (
      <div className="rounded-lg border border-[#E2E5DE] bg-white p-10 text-center text-sm">
        Đang tải danh mục và thương hiệu...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1B5038]">
            Dữ liệu sản phẩm
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[#0B2419]">
            Danh mục & thương hiệu
          </h1>
        </div>
        <Button
          variant="secondary"
          type="button"
          disabled={loading || busy}
          onClick={() => void load()}
        >
          Làm mới
        </Button>
      </header>

      <p className="text-sm text-[#606863]">
        Ngừng hoạt động (INACTIVE) sẽ ẩn và chặn mua mới các sản phẩm liên quan, kể cả danh mục con.
        Đơn cũ và nghiệp vụ kho vẫn được xử lý. Kích hoạt lại để tiếp tục hiển thị và bán hàng.
      </p>

      {error && !renameTarget && (
        <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <nav aria-label="Danh mục và thương hiệu" className="flex flex-wrap gap-2">
        {(['categories', 'brands'] as const).map((tab) => (
          <Button
            variant="ghost"
            key={tab}
            type="button"
            aria-current={activeTab === tab ? 'page' : undefined}
            onClick={() => {
              setMetadataSearch('');
              setCategoryLevel('all');
              onNavigateTab(tab, tab);
              setError(null);
            }}
            className={activeTab === tab ? 'action-primary' : 'action-secondary'}
          >
            {{ categories: 'Danh mục', brands: 'Thương hiệu' }[tab]}
          </Button>
        ))}
      </nav>

      {canWrite && (
        <form
          onSubmit={createCurrent}
          className="grid gap-3 rounded-lg border border-[#E2E5DE] bg-white p-5 md:grid-cols-2 xl:grid-cols-4"
        >
          <Label className="space-y-1">
            <span className="text-xs font-semibold">Tên *</span>
            <Input
              className="w-full"
              variant="compact"
              value={name}
              maxLength={150}
              onChange={(event) => setName(event.target.value)}

              disabled={busy}
              required
            />
          </Label>
          {activeTab === 'categories' && (
            <Label className="space-y-1">
              <span className="text-xs font-semibold">Danh mục cha</span>
              <NativeSelect
                className="w-full"
                variant="compact"
                value={parentId}
                onChange={(event) => setParentId(event.target.value)}

                disabled={busy}
              >
                <option value="">Danh mục gốc</option>
                {categories
                  .filter((category) => category.status === 'ACTIVE')
                  .map((category) => (
                    <option key={category.category_id} value={category.category_id}>
                      {category.name}
                    </option>
                  ))}
              </NativeSelect>
            </Label>
          )}
          <div className="flex items-end gap-2">
            <Button variant="default" type="submit" disabled={busy}>
              {busy ? 'Đang xử lý...' : 'Tạo mới'}
            </Button>
            <Button variant="secondary" type="button" disabled={busy} onClick={resetForm}>
              Xóa nhập
            </Button>
          </div>
        </form>
      )}

      {activeTab === 'categories' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-3 rounded-lg border border-[#E2E5DE] bg-white p-4">
            <Label className="min-w-0 flex-1 space-y-1 text-sm">
              <span className="text-xs font-semibold">Tìm danh mục</span>
              <Input
                className="w-full"
                variant="compact"
                aria-label="Tìm danh mục"
                value={metadataSearch}
                onChange={(event) => setMetadataSearch(event.target.value)}

                placeholder="Tên hoặc đường dẫn danh mục"
              />
            </Label>
            <Label className="space-y-1 text-sm">
              <span className="text-xs font-semibold">Cấp danh mục</span>
              <NativeSelect
                variant="compact"
                aria-label="Cấp danh mục"
                value={categoryLevel}
                onChange={(event) => setCategoryLevel(event.target.value as typeof categoryLevel)}
              >
                <option value="all">Tất cả cấp</option>
                <option value="root">Danh mục gốc</option>
                <option value="child">Danh mục con</option>
              </NativeSelect>
            </Label>
            {metadataSearch.trim() && (
              <Button variant="secondary" type="button" onClick={() => setMetadataSearch('')}>
                Xóa tìm kiếm
              </Button>
            )}
          </div>
          <div className="overflow-x-auto rounded-lg border border-[#E2E5DE] bg-white">
            <Table className="min-w-full text-left text-sm">
              <TableHeader className="bg-[#F5F6F2] text-xs uppercase tracking-wide text-[#606863]">
                <TableRow>
                  <TableHead className="px-4 py-3">Tên</TableHead>
                  <TableHead className="px-4 py-3">Quan hệ</TableHead>
                  <TableHead className="px-4 py-3" />
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-[#E2E5DE]">
                {filteredCategories.map((category) => (
                  <TableRow key={category.category_id}>
                    <TableCell className="px-4 py-3 font-semibold">{category.name}</TableCell>
                    <TableCell className="px-4 py-3 text-xs text-[#606863]">
                      {category.parent_category_id === null
                        ? 'Danh mục gốc'
                        : `Danh mục cha #${category.parent_category_id}`}
                      <span className="ml-2">
                        {category.status === 'ACTIVE' ? 'Đang hoạt động' : 'Ngừng hiển thị / bán'}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      {canWrite && (
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button
                            variant="secondary"
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void changeStatus(
                                'categories',
                                category.category_id,
                                category.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                                category.name,
                              )
                            }
                          >
                            {category.status === 'ACTIVE'
                              ? 'Ngừng hiển thị / bán'
                              : 'Kích hoạt lại'}
                          </Button>
                          <Button
                            variant="secondary"
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setError(null);
                              setRenameTarget({
                                kind: 'categories',
                                id: category.category_id,
                                name: category.name,
                              });
                              setRenameValue(category.name);
                            }}
                          >
                            Đổi tên
                          </Button>
                          <Button
                            variant="destructive"
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void removeMaster('categories', category.category_id, category.name)
                            }
                          >
                            Xóa
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {activeTab === 'brands' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-3 rounded-lg border border-[#E2E5DE] bg-white p-4">
            <Label className="min-w-0 flex-1 space-y-1 text-sm">
              <span className="text-xs font-semibold">Tìm thương hiệu</span>
              <Input
                className="w-full"
                variant="compact"
                aria-label="Tìm thương hiệu"
                value={metadataSearch}
                onChange={(event) => setMetadataSearch(event.target.value)}

                placeholder="Tên hoặc đường dẫn thương hiệu"
              />
            </Label>
            {metadataSearch.trim() && (
              <Button variant="secondary" type="button" onClick={() => setMetadataSearch('')}>
                Xóa tìm kiếm
              </Button>
            )}
          </div>
          <div className="overflow-x-auto rounded-lg border border-[#E2E5DE] bg-white">
            <Table className="min-w-full text-left text-sm">
              <TableHeader className="bg-[#F5F6F2] text-xs uppercase tracking-wide text-[#606863]">
                <TableRow>
                  <TableHead className="px-4 py-3">Thương hiệu</TableHead>
                  <TableHead className="px-4 py-3">Trạng thái</TableHead>
                  <TableHead className="px-4 py-3" />
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-[#E2E5DE]">
                {filteredBrands.map((brand) => (
                  <TableRow key={brand.brand_id}>
                    <TableCell className="px-4 py-3 font-semibold">{brand.name}</TableCell>
                    <TableCell className="px-4 py-3 text-xs text-[#606863]">
                      {brand.status === 'ACTIVE' ? 'Đang hoạt động' : 'Ngừng hiển thị / bán'}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      {canWrite && (
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button
                            variant="secondary"
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void changeStatus(
                                'brands',
                                brand.brand_id,
                                brand.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                                brand.name,
                              )
                            }
                          >
                            {brand.status === 'ACTIVE' ? 'Ngừng hiển thị / bán' : 'Kích hoạt lại'}
                          </Button>
                          <Button
                            variant="secondary"
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setError(null);
                              setRenameTarget({
                                kind: 'brands',
                                id: brand.brand_id,
                                name: brand.name,
                              });
                              setRenameValue(brand.name);
                            }}
                          >
                            Đổi tên
                          </Button>
                          <Button
                            variant="destructive"
                            type="button"
                            disabled={busy}
                            onClick={() => void removeMaster('brands', brand.brand_id, brand.name)}
                          >
                            Xóa
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {renameTarget && canWrite && (
        <Modal title={`Đổi tên: ${renameTarget.name}`} onClose={closeRename} busy={busy}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void saveRename();
            }}
            className="space-y-4"
          >
            <Label className="block space-y-1">
              <span className="text-sm font-semibold">Tên mới</span>
              <Input
                variant="plain"
                autoFocus
                value={renameValue}
                onChange={(event) => setRenameValue(event.target.value)}
                className="w-full"
                maxLength={150}
                required
              />
            </Label>
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" type="button" disabled={busy} onClick={closeRename}>
                Hủy
              </Button>
              <Button variant="default" type="submit" disabled={busy || !renameValue.trim()}>
                Lưu
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

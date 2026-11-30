import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
import { Input } from '@/shared/ui/input';
import { Card } from '@/shared/ui/card';
import { NativeSelect } from '@/shared/ui/native-select';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/shared/ui/table';
import { Modal } from '@/shared/components/DialogPanels';
import { useState, type FormEvent } from 'react';
import { adminCatalogMetaService } from '../api/adminCatalogMetaApi';
import { useAdminCatalogMeta } from '../hooks/useAdminCatalogMeta';
import type { BrandPatchInput, CatalogEntityStatus } from '../types';

type Tab = 'categories' | 'brands';
type RenameDraft = { id: number; name: string; value: string };

const emptyCreateDraft = { name: '', parentId: '' };

interface Props {
  activeTab: Tab;
  onNavigateTab: (tab: string, breadcrumb: string) => void;
  showToast: (message: string) => void;
  canWrite: boolean;
}

export function AdminCatalogMetadataPage({ activeTab, showToast, onNavigateTab, canWrite }: Props) {
  const { meta, loading, busy, error, reload, clearError, runMutation } = useAdminCatalogMeta(
    'Không thể tải danh mục và thương hiệu.',
  );
  const [metadataSearch, setMetadataSearch] = useState('');
  const [categoryLevel, setCategoryLevel] = useState<'all' | 'root' | 'child'>('all');
  const [createDraft, setCreateDraft] = useState(emptyCreateDraft);
  const [renameDraft, setRenameDraft] = useState<RenameDraft | null>(null);
  const isCategory = activeTab === 'categories';

  const resetForm = () => setCreateDraft(emptyCreateDraft);
  const updateEntry = (id: number, patch: BrandPatchInput) =>
    isCategory
      ? adminCatalogMetaService.updateCategory(id, patch)
      : adminCatalogMetaService.updateBrand(id, patch);

  async function createCurrent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = createDraft.name.trim();
    if (!canWrite || busy || !name) return;

    const created = await runMutation(
      () => {
        if (!isCategory) return adminCatalogMetaService.createBrand({ name });
        const parent = createDraft.parentId ? Number(createDraft.parentId) : null;
        if (parent !== null && (!Number.isSafeInteger(parent) || parent <= 0)) {
          throw new Error('Danh mục cha không hợp lệ.');
        }
        return adminCatalogMetaService.createCategory({ name, parent_category_id: parent });
      },
      'Không thể tạo danh mục hoặc thương hiệu.',
      resetForm,
    );
    if (created) showToast('Đã cập nhật danh mục và thương hiệu.');
  }

  function closeRename() {
    setRenameDraft(null);
    clearError();
  }

  async function saveRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canWrite || busy || !renameDraft || !renameDraft.value.trim()) return;
    const saved = await runMutation(
      () => updateEntry(renameDraft.id, { name: renameDraft.value.trim() }),
      'Không thể cập nhật tên.',
      () => setRenameDraft(null),
    );
    if (saved) showToast('Đã cập nhật tên.');
  }

  async function removeEntry(id: number, label: string) {
    if (
      !canWrite ||
      busy ||
      !window.confirm(`Xóa ${label}? Chỉ xóa được mục không còn được tham chiếu.`)
    ) {
      return;
    }
    await runMutation(
      () =>
        isCategory
          ? adminCatalogMetaService.deleteCategory(id)
          : adminCatalogMetaService.deleteBrand(id),
      'Không thể xóa danh mục hoặc thương hiệu đang được sử dụng.',
    );
  }

  async function changeStatus(id: number, status: CatalogEntityStatus, label: string) {
    if (!canWrite || busy) return;
    const message =
      status === 'INACTIVE'
        ? `Ngừng hiển thị và chặn mua mới các sản phẩm thuộc ${label}? Danh mục con cũng bị ảnh hưởng.`
        : `Kích hoạt lại ${label}? Các sản phẩm đáp ứng điều kiện bán sẽ xuất hiện trở lại.`;
    if (!window.confirm(message)) return;

    const updated = await runMutation(
      () => updateEntry(id, { status }),
      'Không thể cập nhật trạng thái.',
    );
    if (updated) showToast('Đã cập nhật trạng thái hiển thị và bán hàng.');
  }

  function renderEntryActions(id: number, name: string, status: CatalogEntityStatus) {
    if (!canWrite) return null;
    const nextStatus = status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    return (
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="secondary"
          type="button"
          disabled={busy}
          onClick={() => void changeStatus(id, nextStatus, name)}
        >
          {status === 'ACTIVE' ? 'Ngừng hiển thị / bán' : 'Kích hoạt lại'}
        </Button>
        <Button
          variant="secondary"
          type="button"
          disabled={busy}
          onClick={() => {
            clearError();
            setRenameDraft({ id, name, value: name });
          }}
        >
          Đổi tên
        </Button>
        <Button
          variant="destructive"
          type="button"
          disabled={busy}
          onClick={() => void removeEntry(id, name)}
        >
          Xóa
        </Button>
      </div>
    );
  }

  const categories = meta?.categories ?? [];
  const brands = meta?.brands ?? [];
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

  if (loading && !meta) {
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
          onClick={() => void reload()}
        >
          Làm mới
        </Button>
      </header>

      <p className="text-sm text-[#606863]">
        Ngừng hoạt động (INACTIVE) sẽ ẩn và chặn mua mới các sản phẩm liên quan, kể cả danh mục con.
        Đơn cũ và nghiệp vụ kho vẫn được xử lý. Kích hoạt lại để tiếp tục hiển thị và bán hàng.
      </p>

      {error && !renameDraft && (
        <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <nav aria-label="Danh mục và thương hiệu" className="flex flex-wrap gap-2">
        {(['categories', 'brands'] as const).map((tab) => (
          <Button
            key={tab}
            type="button"
            aria-current={activeTab === tab ? 'page' : undefined}
            onClick={() => {
              setMetadataSearch('');
              setCategoryLevel('all');
              onNavigateTab(tab, tab);
              clearError();
            }}
            variant={activeTab === tab ? 'default' : 'secondary'}
          >
            {{ categories: 'Danh mục', brands: 'Thương hiệu' }[tab]}
          </Button>
        ))}
      </nav>

      {canWrite && (
        <Card asChild className="rounded-lg border-[#E2E5DE]">
          <form onSubmit={createCurrent} className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <Label className="space-y-1">
              <span className="text-xs font-semibold">Tên *</span>
              <Input
                className="w-full"
                variant="compact"
                value={createDraft.name}
                maxLength={150}
                onChange={(event) => setCreateDraft({ ...createDraft, name: event.target.value })}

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
                  value={createDraft.parentId}
                  onChange={(event) =>
                    setCreateDraft({ ...createDraft, parentId: event.target.value })
                  }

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
        </Card>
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
                      {renderEntryActions(category.category_id, category.name, category.status)}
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
                      {renderEntryActions(brand.brand_id, brand.name, brand.status)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {renameDraft && canWrite && (
        <Modal title={`Đổi tên: ${renameDraft.name}`} onClose={closeRename} busy={busy}>
          <form onSubmit={saveRename} className="space-y-4">
            <Label className="block space-y-1">
              <span className="text-sm font-semibold">Tên mới</span>
              <Input
                variant="plain"
                autoFocus
                value={renameDraft.value}
                onChange={(event) => setRenameDraft({ ...renameDraft, value: event.target.value })}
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
              <Button variant="default" type="submit" disabled={busy || !renameDraft.value.trim()}>
                Lưu
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

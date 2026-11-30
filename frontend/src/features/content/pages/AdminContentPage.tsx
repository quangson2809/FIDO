import { useAdminContent } from '@/features/content/hooks/useAdminContent';
import React from 'react';
import { Modal } from '../../../shared/components/DialogPanels';
import { SearchBar } from '../../../shared/components/SearchBar';
import { Button } from '../../../shared/ui/button';
import { Input } from '../../../shared/ui/input';
import { Label } from '../../../shared/ui/label';
import { Textarea } from '../../../shared/ui/textarea';

export const AdminContentPage: React.FC<{
  showToast: (msg: string) => void;
  canWrite: boolean;
}> = ({ showToast, canWrite }) => {
  const {
    search,
    setSearch,
    preview,
    setPreview,
    creating,
    setCreating,
    draft,
    setDraft,
    pages,
    detail,
    detailLoading,
    selectedId,
    title,
    setTitle,
    content,
    setContent,
    loading,
    setLoading,
    setRevision,
    saving,
    error,
    canDiscard,
    selectPage,
    save,
    changeStatus,
    createDraft,
    filteredPages,
  } = useAdminContent({ showToast, canWrite });
  return (
    <section className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1B5038]">
          Trang nội dung
        </p>
        <h1 className="mt-1 font-serif text-3xl">Quản lý nội dung</h1>
        <p className="mt-2 max-w-3xl text-sm text-[#606863]">
          Chỉnh sửa các trang chính sách và nội dung hiển thị tại cửa hàng.
        </p>
      </header>
      {canWrite && (
        <Button
          variant="default"
          type="button"
          disabled={saving}
          onClick={() => {
            if (canDiscard()) setCreating(true);
          }}
        >
          Tạo bản nháp nội dung
        </Button>
      )}
      {creating && (
        <Modal
          title="Soạn bản nháp nội dung"
          busy={saving}
          onClose={() => {
            if (!saving && canDiscard()) setCreating(false);
          }}
        >
          <form onSubmit={createDraft} className="space-y-3">
            <fieldset disabled={saving} className="space-y-3">
              <Label>
                Mã đường dẫn
                <Input
                  variant="default"
                  required
                  maxLength={180}
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  value={draft.page_code}
                  onChange={(e) =>
                    setDraft((current) => ({ ...current, page_code: e.target.value }))
                  }
                />
              </Label>
              <Label>
                Tiêu đề bản nháp
                <Input
                  variant="default"
                  required
                  maxLength={255}
                  value={draft.title}
                  onChange={(e) => setDraft((current) => ({ ...current, title: e.target.value }))}
                />
              </Label>
              <Label>
                Nội dung bản nháp
                <Textarea
                  variant="default"
                  required
                  rows={8}
                  value={draft.content}
                  onChange={(e) => setDraft((current) => ({ ...current, content: e.target.value }))}
                />
              </Label>
              {error && <p role="alert">{error}</p>}
              <Button variant="default" type="submit">
                Lưu bản nháp
              </Button>
            </fieldset>
          </form>
        </Modal>
      )}
      <Button
        variant="secondary"
        type="button"
        aria-pressed={preview}
        onClick={() => setPreview((value) => !value)}
      >
        {preview ? 'Ẩn xem trước' : 'Xem trước nội dung'}
      </Button>
      {preview && detail && (
        <article className="rounded-xl border border-[#E2E5DE] bg-white p-6">
          <h2 className="font-serif text-2xl">{title}</h2>
          <p className="mt-4 whitespace-pre-wrap leading-7">{content}</p>
        </article>
      )}
      {error && (
        <div role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
          <Button
            variant="secondary"
            type="button"
            className="mt-2"
            onClick={() => {
              setLoading(true);
              setRevision((value) => value + 1);
            }}
          >
            Thử lại
          </Button>
        </div>
      )}
      {loading ? (
        <div className="p-8 text-center text-sm text-[#687069]">Đang tải...</div>
      ) : pages.length === 0 ? (
        <div className="border border-[#E8E9E3] bg-white p-8 text-center text-sm text-[#687069]">
          Chưa có trang nội dung để chỉnh sửa.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
          <aside className="border border-[#E8E9E3] bg-white p-3">
            <p className="px-2 pb-2 text-xs font-bold uppercase text-[#687069]">Trang nội dung</p>
            <SearchBar
              label="Tìm trang nội dung"
              value={search}
              onChange={setSearch}
              count={filteredPages.length}
            />
            {filteredPages.length === 0 && (
              <p className="p-3 text-sm">Không có trang khớp tìm kiếm.</p>
            )}
            <div className="space-y-1">
              {filteredPages.map((page) => (
                <Button
                  variant="ghost"
                  key={page.page_id}
                  type="button"
                  onClick={() => {
                    if (!saving && canDiscard()) selectPage(page);
                  }}
                  className={`w-full px-3 py-2 text-left text-sm ${selectedId === page.page_id ? 'action-elevated bg-forest-deep text-white' : 'hover:bg-[#F5F6F2]'}`}
                >
                  <span className="block font-semibold">{page.title}</span>
                  <span className="block font-mono text-[10px] opacity-70">{page.page_code}</span>
                </Button>
              ))}
            </div>
          </aside>
          <form onSubmit={save} className="border border-[#E8E9E3] bg-white p-5">
            <fieldset disabled={saving || detailLoading || !detail} className="contents">
              {detailLoading && <p role="status">Đang tải nội dung trang...</p>}
              {detail && (
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <p>
                    {'Trạng thái: '}
                    {detail.status === 'PUBLISHED'
                      ? 'Đã công bố'
                      : detail.status === 'ARCHIVED'
                        ? 'Đã lưu trữ'
                        : 'Bản nháp'}
                  </p>
                  {canWrite && (
                    <>
                      {detail.status === 'DRAFT' && (
                        <Button
                          variant="default"
                          type="button"
                          onClick={() => void changeStatus('PUBLISHED')}
                        >
                          Công bố
                        </Button>
                      )}
                      {detail.status === 'PUBLISHED' && (
                        <Button
                          variant="secondary"
                          type="button"
                          onClick={() => void changeStatus('DRAFT')}
                        >
                          Gỡ công bố
                        </Button>
                      )}
                      {detail.status !== 'ARCHIVED' && (
                        <Button
                          variant="secondary"
                          type="button"
                          onClick={() => void changeStatus('ARCHIVED')}
                        >
                          Lưu trữ
                        </Button>
                      )}
                      {detail.status === 'ARCHIVED' && (
                        <Button
                          variant="secondary"
                          type="button"
                          onClick={() => void changeStatus('DRAFT')}
                        >
                          Khôi phục bản nháp
                        </Button>
                      )}
                    </>
                  )}
                </div>
              )}
              <Label className="block text-xs font-semibold">
                Tiêu đề
                <Input
                  variant="compact"
                  disabled={!canWrite}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={255}
                  className="mt-1 w-full"
                />
              </Label>
              <Label className="mt-4 block text-xs font-semibold">
                Nội dung
                <Textarea
                  variant="compact"
                  disabled={!canWrite}
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  rows={18}
                  className="mt-1 w-full leading-6"
                />
              </Label>
              <div className="mt-4 flex items-center justify-between gap-4">
                <p className="text-xs text-[#687069]">
                  Kiểm tra bản xem trước trước khi lưu nội dung.
                </p>
                <Button
                  variant="default"
                  type="submit"
                  disabled={
                    !canWrite ||
                    saving ||
                    detailLoading ||
                    !detail ||
                    selectedId == null ||
                    !title.trim() ||
                    !content.trim()
                  }
                >
                  {saving ? 'Đang lưu...' : 'Lưu nội dung'}
                </Button>
              </div>
            </fieldset>
          </form>
        </div>
      )}
    </section>
  );
};

import { contentService } from '@/features/content/api/service';
import type { ContentPageDto, ContentPageSummaryDto } from '@/features/content/types';
import { getApiErrorMessage } from '@/services/http/apiError';
import { useDirtyForm } from '@/shared/admin/dirtyFormContext';
import React, { useEffect, useState } from 'react';

export function useAdminContent({
  showToast,
  canWrite,
}: {
  showToast: (message: string) => void;
  canWrite: boolean;
}) {
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState(false);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ page_code: '', title: '', content: '' });
  const [pages, setPages] = useState<ContentPageSummaryDto[]>([]);
  const [detail, setDetail] = useState<ContentPageDto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedPage = detail;
  const canDiscard = useDirtyForm(
    Boolean(selectedPage && (title !== selectedPage.title || content !== selectedPage.content)) ||
      Boolean(creating && (draft.page_code || draft.title || draft.content)),
  );
  const selectPage = (page: ContentPageSummaryDto) => {
    if (page.page_id === selectedId) return;
    setDetail(null);
    setSelectedId(page.page_id);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const result = await contentService.getAdminPages();
        if (!active) return;
        setPages(result);
        if (result.length > 0) setSelectedId((current) => current ?? result[0].page_id);
        setError(null);
      } catch (requestError: unknown) {
        if (active) setError(getApiErrorMessage(requestError, 'Không thể tải content pages.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [revision]);

  useEffect(() => {
    if (selectedId === null) return;
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (active) {
          setDetailLoading(true);
          setDetail(null);
        }
        return contentService.getAdminPage(selectedId);
      })
      .then((page) => {
        if (!active) return;
        setDetail(page);
        setTitle(page.title);
        setContent(page.content);
        setError(null);
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError, 'Không thể tải nội dung trang.'));
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId, revision]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (
      saving ||
      detailLoading ||
      !detail ||
      !canWrite ||
      selectedId == null ||
      !title.trim() ||
      !content.trim()
    )
      return;
    setSaving(true);
    try {
      const updated = await contentService.updatePage(selectedId, {
        title: title.trim(),
        content: content.trim(),
      });
      setPages((current) =>
        current.map((page) => (page.page_id === updated.page_id ? updated : page)),
      );
      setDetail(updated);
      setTitle(updated.title);
      setContent(updated.content);
      showToast('Đã cập nhật nội dung.');
    } catch (requestError: unknown) {
      showToast(getApiErrorMessage(requestError, 'Không thể cập nhật nội dung.'));
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (status: ContentPageSummaryDto['status']) => {
    if (!detail || saving || !canWrite || !canDiscard()) return;
    const selected = detail.page_id;
    setSaving(true);
    setError(null);
    try {
      const updated = await contentService.updatePage(selected, { status });
      setDetail(updated);
      setTitle(updated.title);
      setContent(updated.content);
      setPages((current) => current.map((page) => (page.page_id === selected ? updated : page)));
      showToast(
        status === 'PUBLISHED'
          ? 'Đã công bố nội dung.'
          : status === 'ARCHIVED'
            ? 'Đã lưu trữ nội dung.'
            : 'Đã gỡ công bố, chuyển về bản nháp.',
      );
    } catch (cause: unknown) {
      setError(getApiErrorMessage(cause, 'Không thể đổi trạng thái nội dung.'));
    } finally {
      setSaving(false);
    }
  };

  const createDraft = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving || !canWrite) return;
    setSaving(true);
    setError(null);
    try {
      const created = await contentService.createPage(draft);
      setPages((current) => [...current, created]);
      setSelectedId(created.page_id);
      setCreating(false);
      setDraft({ page_code: '', title: '', content: '' });
      showToast('Đã tạo bản nháp.');
    } catch (cause: unknown) {
      setError(getApiErrorMessage(cause, 'Không thể tạo bản nháp.'));
    } finally {
      setSaving(false);
    }
  };

  const filteredPages = pages.filter((page) =>
    `${page.title} ${page.page_code}`
      .toLocaleLowerCase('vi-VN')
      .includes(search.trim().toLocaleLowerCase('vi-VN')),
  );

  return {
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
  };
}

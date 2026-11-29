import { contentService } from '@/features/content/api/service';
import type { PublicContentPageDto } from '@/features/content/types';
import { normalizeApiError } from '@/services/http/apiError';
import { getStorefrontErrorMessage } from '@/services/http/storefrontError';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const POLICY_PAGE_CODES = ['shipping-policy', 'return-policy', 'privacy-policy'] as const;

export function usePublicContent() {
  const navigate = useNavigate();
  const [pages, setPages] = useState<PublicContentPageDto[]>([]);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadPolicies = async () => {
      setLoading(true);
      try {
        const results = await Promise.allSettled(
          POLICY_PAGE_CODES.map((pageCode) => contentService.getPublicPage(pageCode)),
        );
        if (!active) return;

        setPages((current) =>
          results.flatMap((result, index) => {
            if (result.status === 'fulfilled') return [result.value];
            const { status } = normalizeApiError(result.reason);
            // Keep a successfully loaded policy on temporary read failures, but respect removal/access denial.
            if (status === 401 || status === 403 || status === 404) return [];
            return current.filter((page) => page.page_code === POLICY_PAGE_CODES[index]);
          }),
        );
        setError(
          results.some((result) => result.status === 'rejected')
            ? 'Một số chính sách chưa tải được. Vui lòng thử lại để xem đầy đủ nội dung.'
            : null,
        );
      } catch (requestError: unknown) {
        if (active) {
          setError(getStorefrontErrorMessage(requestError, 'Không thể tải nội dung chính sách.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadPolicies();
    return () => {
      active = false;
    };
  }, [retry]);

  return { navigate, pages, setRetry, loading, error };
}

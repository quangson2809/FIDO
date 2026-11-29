import { usePublicContent } from '@/features/content/hooks/usePublicContent';
import React from 'react';
import { QueryFeedback } from '../../../shared/components/QueryFeedback';
import { Button } from '../../../shared/ui/button';

export const PolicyPage: React.FC = () => {
  const { navigate, pages, setRetry, loading, error } = usePublicContent();
  return (
    <div className="min-h-[60vh] bg-[#FAF9F5] px-4 py-12 text-[#0B2419]">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="border border-[#E8E9E3] bg-white p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#687069]">
            Thông tin mua hàng
          </p>
          <h1 className="mt-2 font-serif text-3xl">Chính sách</h1>
          <p className="mt-4 text-sm leading-6 text-[#606863]">
            Tìm hiểu chính sách giao hàng, trả hàng và quyền riêng tư trước khi đặt hàng.
          </p>
        </div>

        <QueryFeedback
          variant="storefront"
          loading={loading}
          error={error}
          onRetry={() => setRetry((value) => value + 1)}
        />

        {pages.length > 0 && (
          <nav aria-label="Mục lục chính sách" className="flex flex-wrap gap-3 text-sm">
            {pages.map((page) => (
              <a
                key={page.page_code}
                className="min-h-11 border bg-white px-4 py-3 underline"
                href={`#${page.page_code}`}
              >
                {page.title}
              </a>
            ))}
          </nav>
        )}
        {pages.map((page) => (
          <article
            id={page.page_code}
            key={page.page_code}
            className="scroll-mt-24 border border-[#E8E9E3] bg-white p-5 sm:p-8"
          >
            <h2 className="mt-2 font-serif text-2xl">{page.title}</h2>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[#424844]">
              {page.content}
            </p>
          </article>
        ))}

        <div className="flex gap-3">
          <Button
            variant="ghost"
            type="button"
            onClick={() => navigate('/')}
            className="border border-[#0B2419] px-4 py-2 text-xs font-bold uppercase"
          >
            Trang chủ
          </Button>
          <Button
            variant="storefront"
            type="button"
            onClick={() => navigate('/orders')}
            className="px-4 py-2"
          >
            Đơn hàng của tôi
          </Button>
        </div>
      </div>
    </div>
  );
};

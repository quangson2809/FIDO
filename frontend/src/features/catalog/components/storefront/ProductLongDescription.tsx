import { RichTextContent } from '@/shared/components/RichTextContent';

export function ProductLongDescription({ description }: { description: string | null }) {
  if (!description?.trim()) return null;

  return (
    <section
      aria-label="Mô tả chi tiết sản phẩm"
      className="border-t border-[#E8E9E3] bg-[#FFFDF5]"
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 lg:px-14">
        <h2 className="mb-8 font-serif text-3xl">Mô tả sản phẩm</h2>
        <RichTextContent value={description} className="text-sm leading-8 text-[#4E5950]" />
      </div>
    </section>
  );
}

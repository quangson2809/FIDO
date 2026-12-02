import { isRichTextHtml, sanitizeRichTextHtml } from '../utils/richTextHtml';
import { cn } from '../utils/cn';
import '../styles/rich-text.css';

export function RichTextContent({ value, className }: { value: string; className?: string }) {
  if (!isRichTextHtml(value)) {
    return <div className={cn('whitespace-pre-wrap break-words', className)}>{value}</div>;
  }

  return (
    <div
      className={cn('rich-text-content', className)}
      dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(value) }}
    />
  );
}

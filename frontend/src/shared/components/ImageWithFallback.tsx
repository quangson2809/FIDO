import { useState, type ImgHTMLAttributes } from 'react';

interface Props extends Pick<
  ImgHTMLAttributes<HTMLImageElement>,
  'srcSet' | 'sizes' | 'fetchPriority'
> {
  src?: string | null;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}
function ImageContent({
  src,
  alt,
  className = '',
  loading = 'lazy',
  srcSet,
  sizes,
  fetchPriority,
}: Props) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    <img
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      fetchPriority={fetchPriority}
      alt={alt}
      loading={loading}
      decoding="async"
      className={className}
      onError={() => setFailed(true)}
    />
  ) : (
    <span
      role="img"
      aria-label={`${alt}: ảnh chưa khả dụng`}
      className={`flex items-center justify-center bg-surface-container-low p-3 text-center text-sm text-muted-grey ${className}`}
    >
      Ảnh chưa khả dụng
    </span>
  );
}
export function ImageWithFallback(props: Props) {
  return <ImageContent key={props.src ?? ''} {...props} />;
}

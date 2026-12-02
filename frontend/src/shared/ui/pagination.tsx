import type { ComponentProps } from 'react';

export function Pagination(props: ComponentProps<'nav'>) {
  return <nav aria-label="Phân trang" data-slot="pagination" {...props} />;
}

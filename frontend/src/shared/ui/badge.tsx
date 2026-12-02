import type { ComponentProps } from 'react';
import { cn } from '../utils/cn';

const tones = {
  active: 'admin-badge-active',
  pending: 'admin-badge-pending',
  muted: 'admin-badge-muted',
};

export function Badge({
  tone = 'active',
  className,
  ...props
}: ComponentProps<'span'> & { tone?: keyof typeof tones }) {
  return (
    <span data-slot="badge" className={cn('admin-badge', tones[tone], className)} {...props} />
  );
}

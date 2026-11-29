import type { ReactNode } from 'react';
import { cn } from '../utils/cn';

export function PageHeader({
  eyebrow,
  title,
  description,
  titleClassName,
}: {
  eyebrow: string;
  title: string;
  description: ReactNode;
  titleClassName?: string;
}) {
  return (
    <header>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1B5038]">{eyebrow}</p>
      <h1 className={cn('mt-1 font-serif text-3xl', titleClassName)}>{title}</h1>
      <p className="mt-2 max-w-3xl text-sm text-[#606863]">{description}</p>
    </header>
  );
}

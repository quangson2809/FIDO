import type { ComponentProps } from 'react';
import type { VariantProps } from 'class-variance-authority';
import { cn } from '../utils/cn';
import { fieldVariants } from './controlVariants';

export function Input({
  className,
  variant,
  ...props
}: ComponentProps<'input'> & VariantProps<typeof fieldVariants>) {
  return (
    <input data-slot="input" className={cn(fieldVariants({ variant }), className)} {...props} />
  );
}

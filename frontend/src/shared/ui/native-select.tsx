import type { ComponentProps } from 'react';
import type { VariantProps } from 'class-variance-authority';
import { cn } from '../utils/cn';
import { fieldVariants } from './controlVariants';

export function NativeSelect({
  className,
  variant,
  ...props
}: ComponentProps<'select'> & VariantProps<typeof fieldVariants>) {
  return (
    <select
      data-slot="native-select"
      className={cn(fieldVariants({ variant }), className)}
      {...props}
    />
  );
}

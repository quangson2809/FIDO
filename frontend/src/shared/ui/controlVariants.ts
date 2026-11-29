import { cva } from 'class-variance-authority';

export const buttonVariants = cva('', {
  variants: {
    variant: {
      default: 'action-primary',
      secondary: 'action-secondary',
      destructive: 'action-danger',
      outline: 'action-secondary',
      ghost: '',
      link: 'underline',
    },
    size: {
      default: '',
      sm: 'min-h-9 px-3 py-1.5',
      lg: 'min-h-12 px-6',
      icon: 'inline-flex h-11 w-11 items-center justify-center',
    },
  },
  defaultVariants: { variant: 'default', size: 'default' },
});

export const fieldVariants = cva('', {
  variants: {
    variant: {
      default: 'field-input',
      compact: 'w-full border border-[#D9DDD6] px-3 py-2 text-sm',
      plain: '',
    },
  },
  defaultVariants: { variant: 'default' },
});

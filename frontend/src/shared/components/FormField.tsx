import { useId, type ReactNode } from 'react';
import { Label } from '../ui/label';
import { cn } from '../utils/cn';

interface FieldAttributes {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

export function FormField({
  id,
  label,
  error,
  className,
  children,
  variant = 'admin',
  errorId: suppliedErrorId,
}: {
  id?: string;
  label: ReactNode;
  error?: string | null;
  errorId?: string;
  variant?: 'admin' | 'storefront';
  className?: string;
  children: ReactNode | ((attributes: FieldAttributes) => ReactNode);
}) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const errorId = suppliedErrorId ?? (error ? `${controlId}-error` : undefined);
  const content =
    typeof children === 'function'
      ? children({ id: controlId, 'aria-invalid': Boolean(error), 'aria-describedby': errorId })
      : children;
  const labelFor = typeof children === 'function' || id ? controlId : undefined;
  if (variant === 'storefront') {
    return (
      <div>
        <Label htmlFor={labelFor} className="block space-y-1.5">
          <span className="text-sm font-semibold text-[#0B2419]">{label}</span>
          {content}
        </Label>
        {error && (
          <p id={errorId} role="alert" className="mt-2 text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
    );
  }
  return (
    <Label htmlFor={labelFor} className={cn('block min-w-0 space-y-1 text-sm', className)}>
      <span className="block text-xs font-semibold">{label}</span>
      {content}
      {error && (
        <span id={errorId} className="block text-xs text-red-700">
          {error}
        </span>
      )}
    </Label>
  );
}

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
}: {
  id?: string;
  label: ReactNode;
  error?: string;
  className?: string;
  children: (attributes: FieldAttributes) => ReactNode;
}) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const errorId = error ? `${controlId}-error` : undefined;
  return (
    <Label htmlFor={controlId} className={cn('block min-w-0 space-y-1 text-sm', className)}>
      <span className="block text-xs font-semibold">{label}</span>
      {children({ id: controlId, 'aria-invalid': Boolean(error), 'aria-describedby': errorId })}
      {error && (
        <span id={errorId} className="block text-xs text-red-700">
          {error}
        </span>
      )}
    </Label>
  );
}

import { useId, type ReactNode } from 'react';
import { Dialog } from '../ui/dialog';
import { Button } from '../ui/button';

interface PanelProps {
  onClose: () => void;
  children: ReactNode;
  busy?: boolean;
}

export function Modal({ title, onClose, children, busy = false }: PanelProps & { title: string }) {
  const titleId = useId();
  return (
    <Dialog
      aria-labelledby={titleId}
      className="admin-modal"
      busy={busy}
      onOpenChange={() => onClose()}
    >
      <header>
        <h2 id={titleId}>{title}</h2>
        <Button
          type="button"
          variant="secondary"
          aria-label="Đóng hộp thoại"
          disabled={busy}
          onClick={onClose}
        >
          ×
        </Button>
      </header>
      {children}
    </Dialog>
  );
}

export function StorefrontDialog({
  name,
  onClose,
  children,
  className = '',
  busy = false,
}: PanelProps & { name: string; className?: string }) {
  return (
    <Dialog
      tabIndex={-1}
      aria-label={name}
      aria-busy={busy}
      className={`storefront-dialog ${className}`}
      busy={busy}
      lockScroll
      trapFocus
      closeOnBackdrop
      onOpenChange={() => onClose()}
    >
      {children}
    </Dialog>
  );
}

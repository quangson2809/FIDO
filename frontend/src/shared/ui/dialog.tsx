import { useCallback, useEffect, useRef, type ComponentProps } from 'react';

export interface DialogProps extends Omit<ComponentProps<'dialog'>, 'open' | 'onClose'> {
  open?: boolean;
  onOpenChange: (open: boolean) => void;
  busy?: boolean;
  lockScroll?: boolean;
  trapFocus?: boolean;
  closeOnBackdrop?: boolean;
}

export function Dialog({
  open = true,
  onOpenChange,
  busy = false,
  lockScroll = false,
  trapFocus = false,
  closeOnBackdrop = false,
  onKeyDown,
  onCancel,
  onClick,
  ref: forwardedRef,
  ...props
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const assignRef = useCallback(
    (element: HTMLDialogElement | null) => {
      ref.current = element;
      if (typeof forwardedRef === 'function') return forwardedRef(element);
      if (forwardedRef) forwardedRef.current = element;
    },
    [forwardedRef],
  );
  useEffect(() => {
    if (!open) return;
    const dialog = ref.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog?.showModal();
    if (lockScroll) document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      if (lockScroll) document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [open, lockScroll]);

  return (
    <dialog
      {...props}
      ref={assignRef}
      data-slot="dialog"
      onCancel={(event) => {
        onCancel?.(event);
        event.preventDefault();
        if (!busy) onOpenChange(false);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (closeOnBackdrop && event.target === event.currentTarget && !busy) onOpenChange(false);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!trapFocus || event.defaultPrevented || event.key !== 'Tab') return;
        const dialog = event.currentTarget;
        const controls = [
          ...dialog.querySelectorAll<HTMLElement>(
            'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
          ),
        ].filter((element) => element.getClientRects().length > 0);
        const first = controls[0];
        const last = controls.at(-1);
        if (!first) {
          event.preventDefault();
          dialog.focus();
        } else if (
          !(document.activeElement instanceof HTMLElement) ||
          !controls.includes(document.activeElement)
        ) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
    />
  );
}

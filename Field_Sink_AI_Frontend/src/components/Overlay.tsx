import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button, IconButton } from './Button';

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
}

/** Moves focus into the dialog when it opens and back to the trigger when it closes. */
function useFocusTrap(open: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current?.querySelector<HTMLElement>('[data-autofocus], textarea, input, select, button:not([aria-label="Close"])');
    el?.focus();
    return () => prev?.focus?.();
  }, [open]);
  return ref;
}

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  width?: number;
}

export function Modal({ open, onClose, title, description, children, footer, width }: ModalProps) {
  const id = useId();
  useEscape(open, onClose);
  const ref = useFocusTrap(open);
  if (!open) return null;
  return createPortal(
    <div className="fs-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} className="fs-modal" style={width ? { maxWidth: width } : undefined}>
        <div className="fs-modal-head">
          <div>
            <h2 id={id} className="fs-h2" style={{ fontSize: 17 }}>
              {title}
            </h2>
            {description ? <p>{description}</p> : null}
          </div>
          <IconButton icon="x" label="Close" size="sm" onClick={onClose} />
        </div>
        {children ? <div className="fs-modal-body">{children}</div> : null}
        {footer ? <div className="fs-modal-foot">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

interface ConfirmProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  tone?: 'primary' | 'danger';
  busy?: boolean;
  disabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}

/** Confirmation for actions that change records (approve, reject, undo, sign-off request). */
export function ConfirmDialog({ open, title, description, confirmLabel, tone = 'primary', busy, disabled, onConfirm, onCancel, children }: ConfirmProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} busy={busy} disabled={disabled} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  width?: number;
}

export function Drawer({ open, onClose, title, subtitle, children, footer, width }: DrawerProps) {
  const id = useId();
  useEscape(open, onClose);
  const ref = useFocusTrap(open);
  if (!open) return null;
  return createPortal(
    <div className="fs-overlay fs-drawer-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} className="fs-drawer" style={width ? { width: `min(${width}px, 100%)` } : undefined}>
        <div className="fs-drawer-head">
          <div style={{ minWidth: 0 }}>
            <h2 id={id} className="fs-h2" style={{ fontSize: 17 }}>
              {title}
            </h2>
            {subtitle ? <div className="fs-muted fs-small" style={{ marginTop: 4 }}>{subtitle}</div> : null}
          </div>
          <IconButton icon="x" label="Close" size="sm" onClick={onClose} />
        </div>
        <div className="fs-drawer-body">{children}</div>
        {footer ? <div className="fs-drawer-foot">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

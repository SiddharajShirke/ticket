import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

type Kind = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  kind: Kind;
  title: string;
  detail?: string;
}
interface ToastApi {
  show: (kind: Kind, title: string, detail?: string) => void;
  success: (title: string, detail?: string) => void;
  error: (title: string, detail?: string) => void;
  info: (title: string, detail?: string) => void;
}

const noop = () => {};
const Ctx = createContext<ToastApi>({ show: noop, success: noop, error: noop, info: noop });
let seq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const show = useCallback((kind: Kind, title: string, detail?: string) => {
    const id = ++seq;
    setItems((xs) => [{ id, kind, title, detail }, ...xs].slice(0, 3)); // newest on top, three at most
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), kind === 'error' ? 7000 : 4500);
  }, []);
  const api = useMemo<ToastApi>(
    () => ({ show, success: (t, d) => show('success', t, d), error: (t, d) => show('error', t, d), info: (t, d) => show('info', t, d) }),
    [show],
  );
  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="fs-toasts" role="region" aria-label="Notifications" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`fs-toast fs-toast-${t.kind}`} role={t.kind === 'error' ? 'alert' : 'status'}>
            <span className="fs-toast-icon">
              <Icon name={t.kind === 'success' ? 'check' : t.kind === 'error' ? 'x' : 'info'} size={14} strokeWidth={2.4} className={t.kind === 'success' ? 'fs-draw' : undefined} />
            </span>
            <div>
              <strong>{t.title}</strong>
              {t.detail ? <p>{t.detail}</p> : null}
            </div>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);

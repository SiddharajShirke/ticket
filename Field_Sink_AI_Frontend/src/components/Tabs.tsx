import type { ReactNode } from 'react';

export interface TabItem<K extends string> {
  key: K;
  label: ReactNode;
  count?: number;
}

/** Segmented tabs (role=tablist). The parent owns the selected key and filters its own data. */
export function Tabs<K extends string>({ items, value, onChange, label, variant = 'pill' }: { items: TabItem<K>[]; value: K; onChange: (k: K) => void; label: string; variant?: 'pill' | 'underline' }) {
  return (
    <div role="tablist" aria-label={label} className={variant === 'pill' ? 'fs-tabs' : 'fs-underline-tabs'}>
      {items.map((t) => (
        <button key={t.key} type="button" role="tab" aria-selected={value === t.key} className="fs-tab" onClick={() => onChange(t.key)}>
          {t.label}
          {t.count != null ? <span className="fs-tab-count">{t.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

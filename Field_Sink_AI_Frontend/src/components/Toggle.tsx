import type { ReactNode } from 'react';

/** An on/off switch. It is a real checkbox underneath, so keyboard and screen readers work as usual. */
export function Toggle({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="fs-switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="fs-switch-track" aria-hidden="true" />
      <span>{label}</span>
    </label>
  );
}

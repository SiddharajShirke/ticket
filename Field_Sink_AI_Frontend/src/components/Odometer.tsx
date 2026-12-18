import { useEffect, useState } from 'react';
import { motionAllowed } from '../lib/motion';

/** A number that rolls up to its value. The final value is what screen readers get. */
export function Odometer({ value, format = (n) => String(n), decimals = 0 }: { value: number; format?: (n: number) => string; decimals?: number }) {
  const moving = motionAllowed();
  const [rolled, setRolled] = useState(0);
  useEffect(() => {
    if (!moving) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 700);
      setRolled(t === 1 ? value : Number((value * (1 - (1 - t) ** 3)).toFixed(decimals)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, decimals, moving]);
  const shown = moving ? rolled : value;
  return (
    <span className="fs-odometer" aria-label={format(value)}>
      <span aria-hidden="true">{format(shown)}</span>
    </span>
  );
}

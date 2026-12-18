import { useState, type ReactNode } from 'react';
import { IconButton } from '../../components';

/** One photo at a time, with previous and next. */
export function PhotoCarousel({ count, render }: { count: number; render: (index: number) => ReactNode }) {
  const [at, setAt] = useState(0);
  const index = Math.min(at, count - 1);
  return (
    <div className="fs-carousel">
      {render(index)}
      {count > 1 ? (
        <div className="fs-row" style={{ justifyContent: 'center', gap: 12 }}>
          <IconButton icon="arrowLeft" label="Previous photo" onClick={() => setAt((index + count - 1) % count)} />
          <span className="fs-small fs-muted" aria-live="polite">
            {index + 1} of {count}
          </span>
          <IconButton icon="arrowRight" label="Next photo" onClick={() => setAt((index + 1) % count)} />
        </div>
      ) : null}
    </div>
  );
}

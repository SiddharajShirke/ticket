import { Skeleton } from './Skeleton';

/** Page-level loading: a labelled status with a skeleton layout. */
export function Loading({ label = 'Loading…', variant = 'page' }: { label?: string; variant?: 'page' | 'inline' | 'cards' }) {
  if (variant === 'inline') {
    return (
      <p role="status" className="fs-row fs-muted" style={{ margin: 0 }}>
        <span className="fs-spinner" aria-hidden="true" /> {label}
      </p>
    );
  }
  return (
    <div role="status" aria-label={label} className="fs-page">
      <span className="sr-only">{label}</span>
      <div className="fs-stack-sm">
        <Skeleton width={120} height={12} />
        <Skeleton width={280} height={26} />
      </div>
      {variant === 'cards' ? (
        <div className="fs-job-grid">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} height={190} radius={16} />
          ))}
        </div>
      ) : (
        <div className="fs-stack">
          <Skeleton height={120} radius={16} />
          <div className="fs-grid-2">
            <Skeleton height={220} radius={16} />
            <Skeleton height={220} radius={16} />
          </div>
        </div>
      )}
    </div>
  );
}

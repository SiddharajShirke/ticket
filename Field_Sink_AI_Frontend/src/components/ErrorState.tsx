import { Button } from './Button';
import { Icon } from './Icon';

export function ErrorState({ title = 'Something went wrong', detail, onRetry }: { title?: string; detail?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="fs-card fs-card-pad" style={{ borderColor: 'var(--red-line)' }}>
      <div className="fs-row" style={{ alignItems: 'flex-start', gap: 14 }}>
        <span className="fs-empty-icon" style={{ background: 'var(--red-50)', color: 'var(--red)', width: 42, height: 42, borderRadius: 12 }}>
          <Icon name="alert" size={20} />
        </span>
        <div className="fs-stack-sm" style={{ flex: 1 }}>
          <p className="fs-h3" style={{ margin: 0 }}>{title}</p>
          {detail ? <p className="fs-muted" style={{ margin: 0 }}>{detail}</p> : null}
          {onRetry ? (
            <div>
              <Button variant="secondary" size="sm" icon="refresh" onClick={onRetry}>
                Try again
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

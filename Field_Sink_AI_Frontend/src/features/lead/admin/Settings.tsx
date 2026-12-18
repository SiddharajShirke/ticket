import { useCallback, useState } from 'react';
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { unwrap } from '../../../api/unwrap';
import { Badge, Button, Card, ConfirmDialog, Empty, ErrorState, FormField, Notice, PageHeader, TextArea, useToast } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { useRuntimeConfig } from '../../../hooks/useRuntimeConfig';
import { errorMessage, formatDateTime, formatMoney, humanize } from '../../../lib/format';
import { PermissionGate, useCan } from '../shared/PermissionGate';

type ConfigValue = components['schemas']['ConfigValue'];
const THRESHOLD = 'approval.cost_threshold';

interface Editing {
  key: string;
  kind: 'number' | 'boolean';
  current: unknown;
  label: string;
}

/**
 * Settings (former Admin, now under Service Lead; FSA-214 threshold change, FSA-697 hot reload).
 * API: GET /admin/config/{key}, PUT /admin/config/{key} (audited, versioned, validated against C5 registry bounds),
 * GET /config/runtime for flags and limits. The server validates every value; the UI only collects it with a reason.
 */
export default function Settings() {
  return (
    <div className="fs-page">
      <PageHeader eyebrow="Administration" title="Settings" description="Business rules and feature switches. Every change is validated by the server, versioned and written to the audit log." />
      <PermissionGate operations={['getConfigValue', 'putConfigValue']} feature="Settings">
        <SettingsBody />
      </PermissionGate>
    </div>
  );
}

function SettingsBody() {
  const canWrite = useCan('putConfigValue');
  const runtime = useRuntimeConfig();
  const loadThreshold = useCallback(async (): Promise<ConfigValue | null> => {
    const r = await api.GET('/admin/config/{key}', { params: { path: { key: THRESHOLD } } });
    if (r.response.status === 404) return null;
    return unwrap(r);
  }, []);
  const threshold = useApi(loadThreshold);
  const [editing, setEditing] = useState<Editing | null>(null);

  const flags = Object.entries(runtime.flags).sort(([a], [b]) => a.localeCompare(b));
  const limits = Object.entries(runtime.limits).sort(([a], [b]) => a.localeCompare(b));

  const afterSave = () => {
    threshold.reload();
    runtime.reload();
  };

  return (
    <>
      <Card icon="approve" title="Approval cost threshold" subtitle="Work orders estimated at or above this amount wait for a Service Lead approval">
        {threshold.status === 'loading' ? (
          <p className="fs-muted">Loading…</p>
        ) : threshold.status === 'error' ? (
          <ErrorState title="Could not load the threshold" detail={threshold.error} onRetry={threshold.reload} />
        ) : !threshold.data ? (
          <Empty compact icon="settings" message="The server does not know this setting yet." />
        ) : (
          <div className="fs-row-between fs-wrap" style={{ gap: 16 }}>
            <div>
              <div style={{ fontSize: 28, fontWeight: 750, color: 'var(--ink)', fontVariantNumeric: 'tabular-nums' }}>
                {typeof threshold.data.value === 'number' ? formatMoney(threshold.data.value) : 'Not set'}
              </div>
              <p className="fs-muted fs-small" style={{ margin: '4px 0 0' }}>
                Version {threshold.data.version}
                {threshold.data.updated_at ? ` · last changed ${formatDateTime(threshold.data.updated_at)}` : ''}
                {typeof threshold.data.value !== 'number' ? ' · no value has been agreed yet (TODO-M1 in the C5 registry)' : ''}
              </p>
            </div>
            {canWrite ? (
              <Button variant="secondary" icon="edit" onClick={() => setEditing({ key: THRESHOLD, kind: 'number', current: threshold.data!.value, label: 'Approval cost threshold' })}>
                Change threshold
              </Button>
            ) : null}
          </div>
        )}
      </Card>

      <Card icon="flag" title="Feature switches" subtitle="Turned on or off for everyone; apps pick up a change within the reload interval">
        {flags.length === 0 ? (
          <Empty compact icon="flag" message="The runtime config has no feature switches." />
        ) : (
          <div className="fs-settings-list">
            {flags.map(([k, v]) => (
              <div key={k} className="fs-settings-row">
                <div>
                  <strong>{humanize(k)}</strong>
                  <code className="fs-muted fs-small">flags.{k}</code>
                </div>
                <span className="fs-row" style={{ gap: 10 }}>
                  <Badge tone={v ? 'success' : 'neutral'}>{v ? 'On' : 'Off'}</Badge>
                  {canWrite ? (
                    <Button size="sm" variant="ghost" onClick={() => setEditing({ key: `flags.${k}`, kind: 'boolean', current: v, label: humanize(k) })}>
                      {v ? 'Turn off' : 'Turn on'}
                    </Button>
                  ) : null}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card icon="gauge" title="Limits" subtitle="Numeric settings currently served to the apps">
        {limits.length === 0 ? (
          <Empty compact icon="gauge" message="No numeric settings have values yet." />
        ) : (
          <div className="fs-settings-list">
            {limits.map(([k, v]) => (
              <div key={k} className="fs-settings-row">
                <div>
                  <strong>{humanize(k.replace(/\./g, ' '))}</strong>
                  <code className="fs-muted fs-small">{k}</code>
                </div>
                <span className="fs-row" style={{ gap: 10 }}>
                  <span className="fs-money">{v}</span>
                  {canWrite ? (
                    <Button size="sm" variant="ghost" icon="edit" onClick={() => setEditing({ key: k, kind: 'number', current: v, label: humanize(k.replace(/\./g, ' ')) })}>
                      Edit
                    </Button>
                  ) : null}
                </span>
              </div>
            ))}
          </div>
        )}
        <p className="fs-hint" style={{ marginTop: 12 }}>
          Settings without an agreed value (TODO-M1 in the C5 registry) are not served and are not listed. Nothing is filled in by the app.
        </p>
      </Card>

      <EditDialog editing={editing} onClose={() => setEditing(null)} onSaved={afterSave} />
    </>
  );
}

function EditDialog({ editing, onClose, onSaved }: { editing: Editing | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [key, setKey] = useState<string | null>(null);

  if ((editing?.key ?? null) !== key) {
    setKey(editing?.key ?? null);
    setValue(editing && typeof editing.current === 'number' ? String(editing.current) : '');
    setReason('');
    setTouched(false);
    setError(null);
  }

  const parsed = editing?.kind === 'boolean' ? !editing.current : value.trim() === '' ? NaN : Number(value);
  const valueOk = editing?.kind === 'boolean' || Number.isFinite(parsed);

  async function save() {
    setTouched(true);
    if (!editing || !valueOk || !reason.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const r = unwrap(await api.PUT('/admin/config/{key}', { params: { path: { key: editing.key } }, body: { value: parsed, reason: reason.trim() } }));
      toast.success('Setting saved', `${editing.label} is now ${String(r.value)} (version ${r.version}). Apps pick it up on their next config reload.`);
      onSaved();
      onClose();
    } catch (e) {
      setError(errorMessage(e, 'The server refused this value.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      open={!!editing}
      title={editing ? (editing.kind === 'boolean' ? `${editing.current ? 'Turn off' : 'Turn on'} ${editing.label}?` : `Change ${editing.label}`) : ''}
      description={editing ? <code>{editing.key}</code> : undefined}
      confirmLabel="Save change"
      busy={busy}
      onConfirm={() => void save()}
      onCancel={onClose}
    >
      <div className="fs-stack-sm">
        {editing?.kind === 'number' ? (
          <FormField
            label="New value"
            type="number"
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            error={touched && !valueOk ? 'Enter a number.' : undefined}
            hint={editing.key === THRESHOLD ? 'Amount in rupees. The server checks it against the allowed range.' : 'The server checks it against the allowed range.'}
            data-autofocus
          />
        ) : null}
        <TextArea
          label="Reason for the change"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          required
          error={touched && !reason.trim() ? 'A reason is required; it is saved in the audit log.' : undefined}
        />
        {error ? <Notice tone="danger">{error}</Notice> : null}
      </div>
    </ConfirmDialog>
  );
}

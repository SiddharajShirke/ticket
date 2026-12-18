import { useCallback, useState } from 'react';
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { Badge, Button, Card, ErrorState, Loading, Notice, PageHeader } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { useSession } from '../../../app/providers/session';

type S = components['schemas'];
type Tool = S['ToolContext']['tools'][number];
type Outcome = { code: number; request: unknown; response: unknown };

/** An empty input with the fields the tool's schema requires. */
function template(tool: Tool): string {
  const schema = tool.input_schema as { required?: string[]; properties?: Record<string, { type?: unknown }> };
  const entries = (schema.required ?? []).map((name) => [name, schema.properties?.[name]?.type === 'number' ? 0 : '']);
  return JSON.stringify(Object.fromEntries(entries), null, 2);
}

const pretty = (value: unknown) => JSON.stringify(value, null, 2);

/** Audit entries and approvals are the lead's; both come from the existing APIs. */
function LeadRecords({ version }: { version: number }) {
  const load = useCallback(async () => {
    void version; // load again after a run
    const [audit, approvals] = await Promise.all([api.GET('/audit', { params: { query: { limit: 100 } } }), api.GET('/approvals', { params: { query: { limit: 100 } } })]);
    return { audit: audit.data?.items ?? [], approvals: approvals.data?.items ?? [] };
  }, [version]);
  const records = useApi(load);
  if (records.status === 'loading') return <Loading />;
  if (records.status === 'error') return <ErrorState detail={records.error} onRetry={records.reload} />;
  const audit = records.data.audit.filter((a) => a.action.startsWith('tool_gateway')).slice(0, 15);
  return (
    <>
      <Card title="Audit log" subtitle="Latest tool gateway actions">
        {audit.length ? (
          <ul>
            {audit.map((a) => (
              <li key={a.audit_id}>
                <strong>{a.action.replace('tool_gateway.', '')}</strong> <Badge tone={a.action.includes('.refused.') ? 'danger' : 'success'}>{a.action.includes('.refused.') ? 'refused' : 'done'}</Badge>
                <div className="fs-muted">
                  {a.actor} · {a.at}
                </div>
                <details>
                  <summary>Before and after</summary>
                  <pre style={{ whiteSpace: 'pre-wrap' }}>{pretty({ before: a.before, after: a.after })}</pre>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <p className="fs-muted">Nothing recorded yet.</p>
        )}
      </Card>
      <Card title="Approvals">
        {records.data.approvals.length ? (
          <ul>
            {records.data.approvals.slice(0, 15).map((a) => (
              <li key={a.approval_id}>
                {a.ticket_id} · {a.est_cost} <Badge tone={a.status === 'approved' ? 'success' : a.status === 'rejected' ? 'danger' : 'warning'}>{a.status}</Badge>
                <div className="fs-muted">{a.approval_id}</div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="fs-muted">No approvals.</p>
        )}
      </Card>
    </>
  );
}

/** The Tool Gateway: what the agent's tools are, who may run them, and running one through the same checks. */
export default function ToolGateway() {
  const { role } = useSession();
  const load = useCallback(async () => {
    const { data, error } = await api.GET('/tool-gateway/context', {});
    if (!data) throw new Error(pretty(error));
    return data;
  }, []);
  const context = useApi(load);
  const [name, setName] = useState('');
  const [input, setInput] = useState('{}');
  const [key, setKey] = useState<string>(() => crypto.randomUUID());
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  if (context.status === 'loading') return <Loading />;
  if (context.status === 'error') return <ErrorState title="Could not load the tools" detail={context.error} onRetry={context.reload} />;
  const tools = context.data.tools;
  const tool = tools.find((t) => t.name === name);

  const choose = (next: string) => {
    const found = tools.find((t) => t.name === next);
    setName(next);
    setInput(found ? template(found) : '{}');
    setKey(crypto.randomUUID());
    setOutcome(null);
    setProblem('');
  };

  const run = async () => {
    setProblem('');
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(input) as Record<string, unknown>;
    } catch {
      setProblem('The input is not valid JSON.');
      return;
    }
    const body = { tool: name, input: parsed, idempotency_key: key };
    setBusy(true);
    try {
      const { data, error, response } = await api.POST('/tool-gateway/execute', { body, params: { header: { 'Idempotency-Key': crypto.randomUUID() } } });
      setOutcome({ code: response.status, request: body, response: data ?? error });
      setVersion((v) => v + 1);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Tool Gateway" description="Every change the AI agent makes goes through these checks: inputs, role, limits, repeat key and audit." />
      <Card title="Tools and permissions">
        <ul>
          {tools.map((t) => (
            <li key={t.name}>
              <strong>{t.name}</strong> <Badge tone={t.available ? 'success' : 'danger'}>{t.available ? 'available' : 'unavailable'}</Badge> <Badge tone={t.allowed ? 'success' : 'danger'}>{t.allowed ? 'you may run it' : 'not allowed for you'}</Badge>
              <div className="fs-muted">
                {t.description} Roles: {t.allowed_roles.join(', ')}. Service: {t.mcp_server}. Permission: {t.permission}.
              </div>
              <details>
                <summary>Input schema</summary>
                <pre style={{ whiteSpace: 'pre-wrap' }}>{pretty(t.input_schema)}</pre>
              </details>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Run a tool">
        <label htmlFor="tg-tool">Tool</label>
        <select id="tg-tool" className="fs-select" value={name} onChange={(e) => choose(e.target.value)}>
          <option value="">Choose a tool</option>
          {tools.map((t) => (
            <option key={t.name} value={t.name}>
              {t.name}
            </option>
          ))}
        </select>
        <label htmlFor="tg-input">Input (JSON)</label>
        <textarea id="tg-input" className="fs-textarea" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
        <label htmlFor="tg-key">Repeat key (idempotency). Run twice with the same key: the action happens once.</label>
        <input id="tg-key" className="fs-input" value={key} onChange={(e) => setKey(e.target.value)} />
        <div className="fs-row">
          <Button onClick={() => void run()} busy={busy} disabled={!tool || !key.trim()}>
            Execute tool
          </Button>
          <Button variant="ghost" onClick={() => setKey(crypto.randomUUID())}>
            New key
          </Button>
        </div>
        {problem ? (
          <Notice tone="danger" title="Not sent">
            {problem}
          </Notice>
        ) : null}
        {outcome ? (
          <div aria-live="polite">
            <p>
              Result: <Badge tone={outcome.code < 300 ? 'success' : 'danger'}>HTTP {outcome.code}</Badge>{' '}
              {(outcome.response as { replayed?: boolean } | undefined)?.replayed ? <Badge tone="warning">repeat: first answer returned, nothing done again</Badge> : null}
            </p>
            <strong>Request</strong>
            <pre style={{ whiteSpace: 'pre-wrap' }}>{pretty(outcome.request)}</pre>
            <strong>Backend response</strong>
            <pre style={{ whiteSpace: 'pre-wrap' }}>{pretty(outcome.response)}</pre>
          </div>
        ) : null}
      </Card>
      {role === 'lead' ? <LeadRecords version={version} /> : <Notice tone="neutral" title="Audit log and approvals are visible to the service lead" />}
    </>
  );
}

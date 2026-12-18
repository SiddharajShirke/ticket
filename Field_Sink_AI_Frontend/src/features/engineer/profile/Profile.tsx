import { useCallback } from 'react';
import { api } from '../../../api/client';
import { unwrap } from '../../../api/unwrap';
import { Badge, Card, ErrorState, KeyValues, Loading, PageHeader } from '../../../components';
import { useApi } from '../../../hooks/useApi';

const text = (value: unknown) => (value === null || value === undefined || value === '' ? '-' : String(value));
const words = (value: string | null | undefined) => (value ? value.replaceAll('_', ' ') : '-');

/** The engineer's own role and certificates, read only, from the database (GET /engineer/profile). */
export default function Profile() {
  const load = useCallback(async () => unwrap(await api.GET('/engineer/profile', {})), []);
  const profile = useApi(load);

  if (profile.status === 'loading') return <Loading />;
  if (profile.status === 'error') return <ErrorState title="Could not load your profile" detail={profile.error} onRetry={profile.reload} />;
  const p = profile.data;
  const status = (expired: boolean) => <Badge tone={expired ? 'danger' : 'success'}>{expired ? 'Expired' : 'Valid'}</Badge>;

  return (
    <>
      <PageHeader title="My profile" description="Your role and certificates. Ask your service lead to correct anything that is wrong." />
      <Card title={p.name}>
        <KeyValues
          items={[
            { label: 'Role', value: words(p.role) },
            { label: 'Level', value: text(p.level) },
            { label: 'Years of experience', value: text(p.years_experience) },
            { label: 'Depot', value: text(p.depot) },
            { label: 'Email', value: text(p.email) },
            { label: 'Phone', value: text(p.phone) },
            { label: 'Open jobs', value: String(p.open_jobs) },
          ]}
        />
      </Card>
      <Card title="Certificates">
        {p.certifications.length ? (
          <ul>
            {p.certifications.map((c) => (
              <li key={c.cert_code}>
                <strong>{c.name}</strong> {status(c.expired)}
                <div className="fs-muted">
                  {[c.issuer, c.cert_no, c.expires_on ? `valid until ${c.expires_on}` : null].filter(Boolean).join(' · ')}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="fs-muted">No certificates recorded.</p>
        )}
      </Card>
      <Card title="Products you can service">
        {p.products.length ? (
          <ul>
            {p.products.map((m) => (
              <li key={m.model_id}>
                {m.name} {status(m.expired)} {m.certified_until ? <span className="fs-muted">until {m.certified_until}</span> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="fs-muted">No product certificates recorded.</p>
        )}
      </Card>
    </>
  );
}

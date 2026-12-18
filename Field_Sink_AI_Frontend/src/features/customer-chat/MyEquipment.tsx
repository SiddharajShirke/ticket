import { useCallback } from 'react';
import { api } from '../../api/client';
import { unwrap } from '../../api/unwrap';
import { Card, Empty, ErrorState, Loading, PageHeader } from '../../components';
import { useApi } from '../../hooks/useApi';

/** The customer's own machines (GET /customer/assets), so they can quote the serial number. */
export default function MyEquipment() {
  const load = useCallback(async () => unwrap(await api.GET('/customer/assets', {})), []);
  const assets = useApi(load);
  if (assets.status === 'loading') return <Loading />;
  if (assets.status === 'error') return <ErrorState title="Could not load your equipment" detail={assets.error} onRetry={assets.reload} />;
  return (
    <>
      <PageHeader title="My equipment" description="The machines we service for you. Quote the serial number when you report a fault." />
      <Card>
        {assets.data.items.length ? (
          <ul className="fs-list">
            {assets.data.items.map((a) => (
              <li key={a.asset_id}>
                <span style={{ minWidth: 0 }}>
                  <span className="fs-strong">{a.model_name ?? a.model_id}</span>
                  <span className="fs-mono fs-muted" style={{ display: 'block' }}>
                    {a.serial_no}
                  </span>
                  <span className="fs-muted" style={{ display: 'block' }}>
                    {[a.address, a.response_hours ? `response within ${a.response_hours} hours` : null].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty compact icon="box" message="No equipment is recorded for you." />
        )}
      </Card>
    </>
  );
}

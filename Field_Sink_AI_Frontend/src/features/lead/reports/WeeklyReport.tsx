import { useCallback } from 'react';
import { api } from '../../../api/client';
import { unwrap } from '../../../api/unwrap';
import { Card, ErrorState, KeyValues, Loading } from '../../../components';
import { useApi } from '../../../hooks/useApi';

/** What the system did by itself in the last seven days (GET /lead/reports/weekly). Read only. */
export function WeeklyReport() {
  const load = useCallback(async () => unwrap(await api.GET('/lead/reports/weekly', {})), []);
  const report = useApi(load);
  return (
    <Card icon="history" title="Last 7 days">
      {report.status === 'loading' ? <Loading /> : null}
      {report.status === 'error' ? <ErrorState title="Could not load the report" detail={report.error} onRetry={report.reload} /> : null}
      {report.status === 'ready' ? (
        <KeyValues
          items={[
            { label: 'Tickets raised', value: report.data.tickets_raised },
            { label: 'Tickets closed', value: report.data.tickets_closed },
            { label: 'Sent to you', value: report.data.sent_to_lead },
            { label: 'Fixes suggested', value: report.data.suggestions_made },
            { label: 'Fixes learned', value: report.data.cases_learned },
            { label: 'Fixes withdrawn (all time)', value: report.data.cases_withdrawn },
            { label: 'AI spend', value: report.data.ai_cost.toFixed(2) },
          ]}
        />
      ) : null}
    </Card>
  );
}

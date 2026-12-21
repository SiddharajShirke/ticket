import type { ReactNode } from 'react';
import { useSession } from '../../../app/providers/session';
import { Card, Empty, Icon, Notice } from '../../../components';

const MOCK = import.meta.env.VITE_MOCK_MODE === 'true';
const PROPOSED = import.meta.env.VITE_MOCK_PROPOSED_LEAD_ADMIN !== 'false';

/** True when GET /me lists the operationId. The UI never assumes a permission the API did not grant. */
export function useCan(operationId: string): boolean {
  const { permissions } = useSession();
  return permissions.includes(operationId);
}

/**
 * Former Admin functions live under Service Lead (exactly three roles). The API contract says which role may call
 * each operation and /me reports it, so this only shows a message when a role really has no access.
 */
export function PermissionGate({ operations, feature, children }: { operations: string[]; feature: string; children: ReactNode }) {
  const { permissions } = useSession();
  const missing = operations.filter((op) => !permissions.includes(op));

  if (missing.length === operations.length)
    return (
      <Card>
        <Empty
          icon="lock"
          title={`${feature} is not available to your account`}
          message="Your role does not have access to this screen. Ask a Service Lead if you need it."
        />
      </Card>
    );

  return (
    <>
      {MOCK && PROPOSED ? (
        <Notice tone="info" icon="eye" title="Mock mode: proposed lead permissions">
          These actions are admin-only in the current contract. Mock mode grants them to the Service Lead to preview the proposed change CC-002. The real API refuses them
          until that change is agreed.
        </Notice>
      ) : null}
      {missing.length ? (
        <Notice tone="warning" title="Some actions are not available">
          The API does not allow: {missing.join(', ')}. Those buttons are hidden.
        </Notice>
      ) : null}
      {children}
    </>
  );
}

export function ReadOnlyHint({ children }: { children: ReactNode }) {
  return (
    <span className="fs-row fs-muted fs-small" style={{ gap: 6 }}>
      <Icon name="lock" size={13} /> {children}
    </span>
  );
}

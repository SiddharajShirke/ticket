import { useCallback } from 'react';
import { api } from '../../api/client';
import type { components } from '../../api/generated/schema';
import { unwrap } from '../../api/unwrap';
import { Card } from '../../components';
import { useApi } from '../../hooks/useApi';
import { PhotoCarousel } from './PhotoCarousel';

type S = components['schemas'];

/** What the customer told the assistant and the photos on the ticket. Shows nothing when there is neither. */
export function TicketStory({ ticket, events }: { ticket: S['Ticket'] | null | undefined; events: S['TicketEvent'][] }) {
  const photos = events
    .filter((e) => e.type === 'photo.added')
    .map((e) => (e.payload as { upload_id?: string } | undefined)?.upload_id)
    .filter((id): id is string => !!id);
  if (!ticket?.description && !photos.length) return null;
  return (
    <Card icon="chat" title="What the customer told us">
      {ticket?.description ? <p className="fs-pre fs-small" style={{ marginTop: 0 }}>{ticket.description}</p> : null}
      {photos.length ? (
        <PhotoCarousel count={photos.length} render={(i) => <Photo key={photos[i]} id={photos[i]} />} />
      ) : null}
    </Card>
  );
}

function Photo({ id }: { id: string }) {
  const load = useCallback(async () => unwrap(await api.GET('/uploads/{id}/link', { params: { path: { id } } })).url, [id]);
  const link = useApi(load);
  if (link.status !== 'ready') return <span className="fs-muted fs-small">{link.status === 'loading' ? 'Loading photo…' : 'Photo not available'}</span>;
  return (
    <a href={link.data} target="_blank" rel="noreferrer">
      <img className="fs-photo" src={link.data} alt="Photo on this ticket" />
    </a>
  );
}

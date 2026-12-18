import { useCallback } from 'react';
import { api } from '../../api/client';
import { unwrap } from '../../api/unwrap';
import { useApi } from '../../hooks/useApi';

/** The before and after photos of a ticket, as short-lived links (FSA-647). Nothing is shown when there are none. */
async function loadPhotos(ticketId: string) {
  const page = unwrap(await api.GET('/tickets/{id}/timeline', { params: { path: { id: ticketId }, query: { limit: 100 } } }));
  const added = page.items.filter((e) => e.type === 'photo.added').map((e) => (e.payload ?? {}) as { upload_id?: string; kind?: string });
  const photos = await Promise.all(
    added.slice(-6).map(async (p) => {
      if (!p.upload_id) return null;
      const link = await api.GET('/uploads/{id}/link', { params: { path: { id: p.upload_id } } });
      return link.data ? { url: link.data.url, label: p.kind === 'after' ? 'After' : 'Before', id: p.upload_id } : null;
    }),
  );
  return photos.filter((p) => p !== null);
}

export function ProofPhotos({ ticketId }: { ticketId: string }) {
  const load = useCallback(() => loadPhotos(ticketId), [ticketId]);
  const photos = useApi(load);
  if (photos.status !== 'ready' || !photos.data.length) return null;
  return (
    <div>
      <div className="fs-label">Photos</div>
      <div className="fs-thumbs">
        {photos.data.map((p) => (
          <figure key={p.id} className="fs-thumb" style={{ margin: 0 }}>
            <img src={p.url} alt={`${p.label} photo`} />
            <figcaption className="fs-small fs-muted">{p.label}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useId, useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import { api } from '../../api/client';
import { unwrap } from '../../api/unwrap';
import { Button, Icon, IconButton } from '../../components';
import { useRuntimeConfig } from '../../hooks/useRuntimeConfig';
import { errorMessage } from '../../lib/format';
import { read, write } from '../../lib/offline/storage';

export interface UploadedFile {
  upload_id: string;
  name: string;
  preview: string;
}

interface Item {
  key: string;
  file: File;
  preview: string;
  state: 'uploading' | 'done' | 'error';
  progress: number;
  upload_id?: string;
  error?: string;
}

interface Props {
  kind: 'customer' | 'before' | 'after';
  ticketId?: string;
  /** after-photo rule (FSA-645): camera only, no gallery or file picker. */
  cameraOnly?: boolean;
  multiple?: boolean;
  compact?: boolean;
  onChange: (files: UploadedFile[]) => void;
}

const CONSENT_KEY = 'consent:photo';
const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif';

/** Client-side resize so photos stay small on slow networks (FSA-402). Falls back to the original file. */
async function resize(file: File, maxSide = 2048): Promise<File> {
  if (typeof createImageBitmap === 'undefined' || !file.type.startsWith('image/') || /heic|heif/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    if (scale === 1) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d')?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' }) : file;
  } catch {
    return file;
  }
}

/** Where the phone is, for the after photo only. Nothing when the person says no or it takes too long. */
function whereAmI(): Promise<GeolocationCoordinates | null> {
  return new Promise((done) => {
    if (!navigator.geolocation) return done(null);
    navigator.geolocation.getCurrentPosition((p) => done(p.coords), () => done(null), { timeout: 3000, maximumAge: 60_000 });
  });
}

/**
 * Photo upload widget (FSA-402) with consent line (FSA-657).
 * Camera / gallery / file / drag-drop / paste, client resize, progress, retry.
 * Sends the file to POST /uploads as multipart; the server scans it, strips the location and stores it on the ticket.
 */
export function UploadWidget({ kind, ticketId, cameraOnly = false, multiple = true, compact = false, onChange }: Props) {
  const { limits } = useRuntimeConfig();
  const maxMb = limits['images.max_upload_mb'];
  const [items, setItems] = useState<Item[]>([]);
  const [consent, setConsent] = useState<boolean>(() => read<boolean>(CONSENT_KEY)?.value === true);
  const [over, setOver] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const consentId = useId();
  const cb = useRef(onChange);
  useEffect(() => {
    cb.current = onChange;
  });

  useEffect(() => {
    cb.current(items.filter((i) => i.state === 'done' && i.upload_id).map((i) => ({ upload_id: i.upload_id!, name: i.file.name, preview: i.preview })));
  }, [items]);

  const patch = (key: string, p: Partial<Item>) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...p } : x)));

  async function upload(item: Item) {
    patch(item.key, { state: 'uploading', progress: 15, error: undefined });
    try {
      const file = await resize(item.file);
      patch(item.key, { progress: 45 });
      patch(item.key, { progress: 70 });
      const form = new FormData();
      form.append('file', file);
      form.append('ticket_id', ticketId ?? '');
      form.append('kind', kind);
      form.append('consent', 'true');
      const at = kind === 'after' ? await whereAmI() : null;
      if (at) {
        form.append('lat', String(at.latitude));
        form.append('lon', String(at.longitude));
      }
      const rec = unwrap(await api.POST('/uploads', { body: form as never, bodySerializer: (body: unknown) => body as FormData }));
      patch(item.key, { state: 'done', progress: 100, upload_id: rec.upload_id });
    } catch (e) {
      patch(item.key, { state: 'error', error: errorMessage(e, 'Upload failed') });
    }
  }

  function add(files: FileList | File[] | null) {
    setProblem(null);
    if (!files?.length) return;
    if (!consent) {
      setProblem('Please confirm the photo consent first.');
      return;
    }
    const list = [...files].slice(0, multiple ? 6 : 1);
    const accepted: Item[] = [];
    for (const f of list) {
      if (!f.type.startsWith('image/')) {
        setProblem(`${f.name} is not an image. Use a JPEG, PNG, WebP or HEIC photo.`);
        continue;
      }
      if (maxMb && f.size > maxMb * 1024 * 1024) {
        setProblem(`${f.name} is larger than ${maxMb} MB.`);
        continue;
      }
      accepted.push({ key: crypto.randomUUID(), file: f, preview: URL.createObjectURL(f), state: 'uploading', progress: 5 });
    }
    setItems((xs) => (multiple ? [...xs, ...accepted] : accepted));
    accepted.forEach((i) => void upload(i));
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (!cameraOnly) add(e.dataTransfer.files);
  };
  const onPaste = (e: ClipboardEvent) => {
    if (!cameraOnly && e.clipboardData.files.length) add(e.clipboardData.files);
  };

  return (
    <div className="fs-stack" onPaste={onPaste}>
      <label className="fs-check" htmlFor={consentId}>
        <input
          id={consentId}
          type="checkbox"
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            write(CONSENT_KEY, e.target.checked, 'draft');
          }}
        />
        <span className="fs-small">
          I agree that these photos are stored privately with this service ticket, used only to diagnose and verify the repair, and deleted after the retention period.
          Faces and personal documents should not appear in the photo.
        </span>
      </label>

      {!compact ? (
        <div
          className="fs-drop"
          data-over={over}
          onDragOver={(e) => {
            e.preventDefault();
            if (!cameraOnly) setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
          onClick={() => (cameraOnly ? camRef.current : fileRef.current)?.click()}
          role="presentation"
        >
          <span className="fs-empty-icon" style={{ margin: '0 auto 8px', background: 'var(--brand-50)', color: 'var(--brand)' }}>
            <Icon name={cameraOnly ? 'camera' : 'image'} size={22} />
          </span>
          <div className="fs-h3">{cameraOnly ? 'Take the photo with your camera' : 'Drop photos here, paste, or choose'}</div>
          <p className="fs-hint" style={{ marginTop: 4 }}>
            {cameraOnly ? 'Gallery upload is not available for this photo. It must be taken now, on site.' : `JPEG, PNG, WebP or HEIC${maxMb ? `, up to ${maxMb} MB each` : ''}.`}
          </p>
        </div>
      ) : null}

      <div className="fs-row fs-wrap">
        <Button variant="secondary" size="sm" icon="camera" onClick={() => camRef.current?.click()} disabled={!consent}>
          Take photo
        </Button>
        {!cameraOnly ? (
          <Button variant="secondary" size="sm" icon="image" onClick={() => fileRef.current?.click()} disabled={!consent}>
            Choose from gallery
          </Button>
        ) : null}
        <input ref={camRef} type="file" accept="image/*" capture="environment" hidden aria-label="Take photo" onChange={(e) => add(e.target.files)} />
        {!cameraOnly ? <input ref={fileRef} type="file" accept={ACCEPT} multiple={multiple} hidden aria-label="Choose photos" onChange={(e) => add(e.target.files)} /> : null}
      </div>

      {problem ? (
        <p role="alert" className="fs-error-text">
          {problem}
        </p>
      ) : null}

      {items.length ? (
        <div className="fs-thumbs">
          {items.map((i) => (
            <div key={i.key} className="fs-thumb">
              <img src={i.preview} alt={i.file.name} />
              <IconButton icon="x" label={`Remove ${i.file.name}`} size="sm" variant="secondary" className="fs-thumb-remove" onClick={() => setItems((xs) => xs.filter((x) => x.key !== i.key))} />
              <div className="fs-thumb-bar">
                {i.state === 'uploading' ? (
                  <div className="fs-progress" role="progressbar" aria-valuenow={i.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${i.file.name}`}>
                    <span style={{ width: `${i.progress}%` }} />
                  </div>
                ) : i.state === 'error' ? (
                  <Button size="sm" variant="danger" icon="refresh" onClick={() => void upload(i)} title={i.error}>
                    Retry
                  </Button>
                ) : (
                  <span className="fs-badge fs-tone-success">
                    <Icon name="check" size={12} /> Attached
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

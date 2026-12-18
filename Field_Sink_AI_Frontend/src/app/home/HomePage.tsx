import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Icon, Loading, ThemeButton } from '../../components';
import { useSession } from '../providers/session';
import { homePathFor } from '../registry';
import type { RouteEntry } from '../routes.registry';
import { decode, hasMouse, motionAllowed, particles } from './effects';

const TITLE = 'Every repair, tracked to done.';

/** The public front page. A signed-in person is taken straight to their own dashboard. */
export function HomePage({ entries }: { entries: RouteEntry[] }) {
  const s = useSession();
  const canvas = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLElement>(null);
  const [title, setTitle] = useState(TITLE);
  const home = s.status === 'authed' && s.role ? homePathFor(entries, s.role) : undefined;
  const showing = s.status !== 'loading' && !home;

  useEffect(() => {
    if (!showing || !canvas.current) return;
    const stopDots = particles(canvas.current);
    const stopDecode = decode(TITLE, setTitle);
    const parallax = () => hero.current?.style.setProperty('--scroll', String(window.scrollY));
    if (motionAllowed()) window.addEventListener('scroll', parallax, { passive: true });
    return () => {
      stopDots();
      stopDecode();
      window.removeEventListener('scroll', parallax);
    };
  }, [showing]);

  if (s.status === 'loading') return <Loading />;
  if (home) return <Navigate to={home} replace />;

  // the Start button leans towards the mouse, on a laptop only
  const pull = (e: PointerEvent<HTMLAnchorElement>) => {
    if (!motionAllowed() || !hasMouse()) return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.transform = `translate(${(e.clientX - box.left - box.width / 2) * 0.25}px, ${(e.clientY - box.top - box.height / 2) * 0.35}px)`;
  };

  return (
    <main className="fs-home">
      <header className="fs-home-bar">
        <span className="fs-row" style={{ gap: 10 }}>
          <span className="fs-brand-mark">
            <Icon name="logo" size={20} strokeWidth={2.2} />
          </span>
          <strong>FieldServe AI</strong>
        </span>
        <span className="fs-row">
          <ThemeButton />
          <Link to="/login" className="fs-btn fs-btn-secondary">
            Login
          </Link>
        </span>
      </header>
      <section className="fs-home-hero" ref={hero}>
        <canvas ref={canvas} aria-hidden="true" />
        <div className="fs-home-copy">
          <h1 aria-label={TITLE}>
            <span aria-hidden="true">{title}</span>
          </h1>
          <p>Report a fault, get the right engineer, see the job close.</p>
          <Link to="/login" className="fs-btn fs-btn-primary fs-btn-lg fs-magnet" onPointerMove={pull} onPointerLeave={(e) => (e.currentTarget.style.transform = '')}>
            Start <Icon name="arrowRight" size={17} />
          </Link>
        </div>
      </section>
    </main>
  );
}

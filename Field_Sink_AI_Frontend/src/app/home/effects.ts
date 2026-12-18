import { motionAllowed } from '../../lib/motion';

/** The home page's few effects. All of them stay off when the person asks for reduced motion. */
export { hasMouse, motionAllowed } from '../../lib/motion';

/** Slowly drifting dots. Few of them, so a mid-range phone keeps up; nothing is drawn while the tab is hidden. */
export function particles(canvas: HTMLCanvasElement): () => void {
  if (!motionAllowed()) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  let dots: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
  let frame = 0;
  const size = () => {
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const count = Math.min(90, Math.round((width * height) / 9000));
    dots = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.25 * ratio,
      vy: (Math.random() - 0.5) * 0.25 * ratio,
      r: (Math.random() * 1.6 + 0.8) * ratio,
    }));
  };
  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = getComputedStyle(canvas).color; // the colour comes from the style sheet, so it follows the theme
    for (const d of dots) {
      d.x = (d.x + d.vx + canvas.width) % canvas.width;
      d.y = (d.y + d.vy + canvas.height) % canvas.height;
      ctx.fillRect(d.x, d.y, d.r, d.r);
    }
    frame = requestAnimationFrame(draw);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (document.visibilityState === 'visible') frame = requestAnimationFrame(draw);
  };
  size();
  run();
  window.addEventListener('resize', size);
  document.addEventListener('visibilitychange', run);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', size);
    document.removeEventListener('visibilitychange', run);
  };
}

/** The title appears letter by letter out of random characters. */
export function decode(text: string, show: (value: string) => void): () => void {
  if (!motionAllowed()) return () => {};
  const glyphs = 'ABCDEFGHKLMNPRSTUVXZ0123456789';
  let done = 0;
  const timer = setInterval(() => {
    done += 1;
    show([...text].map((c, i) => (i < done || c === ' ' ? c : glyphs[Math.floor(Math.random() * glyphs.length)])).join(''));
    if (done >= text.length) clearInterval(timer);
  }, 32);
  return () => clearInterval(timer);
}

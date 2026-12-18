/** Effects run only when the browser can say the person has not asked for reduced motion. */
export const motionAllowed = () => typeof window.matchMedia === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const hasMouse = () => typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 961px)').matches;

/** Cards you can click get a soft light under the mouse (laptop only). */
export function spotlight(): () => void {
  if (!motionAllowed() || !hasMouse()) return () => {};
  const move = (e: PointerEvent) => {
    const card = (e.target as Element | null)?.closest?.<HTMLElement>('.fs-card-interactive, .fs-kanban-card');
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - box.left}px`);
    card.style.setProperty('--my', `${e.clientY - box.top}px`);
  };
  document.addEventListener('pointermove', move, { passive: true });
  return () => document.removeEventListener('pointermove', move);
}

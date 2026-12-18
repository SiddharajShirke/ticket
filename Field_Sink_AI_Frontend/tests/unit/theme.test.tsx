import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusPill, ThemeButton } from '../../src/components';

const read = (path: string) => readFileSync(path, 'utf8');
const tokens = read('src/styles/tokens.css');

function variables(selector: string): Record<string, string> {
  const start = tokens.indexOf(`${selector} {`);
  const block = tokens.slice(start, tokens.indexOf('\n}', start));
  return Object.fromEntries([...block.matchAll(/--([\w-]+): (#[0-9A-Fa-f]{6});/g)].map((m) => [m[1], m[2]]));
}

function contrast(a: string, b: string) {
  const light = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const STATES = ['new', 'triaged', 'awaiting_approval', 'approved', 'offered', 'assigned', 'scheduled', 'in_progress', 'awaiting_review', 'closed', 'escalated', 'cancelled'];
const PAIRS = [
  ['ink', 'canvas'], ['ink', 'surface'], ['ink-2', 'surface'], ['muted', 'canvas'], ['muted', 'surface'], ['on-brand', 'brand'], ['on-red', 'red'],
  ['brand', 'surface'], ['brand-700', 'brand-50'], ['red', 'red-50'], ['amber', 'amber-50'], ['green', 'green-50'], ['blue', 'blue-50'], ['violet', 'violet-50'],
  ...STATES.map((s) => [`state-${s}-fg`, `state-${s}-bg`]),
];

describe('theme', () => {
  it.each([':root', ":root[data-theme='dark']"])('%s: every text colour reads at 4.5:1 or better', (selector) => {
    const v = variables(selector);
    const panel = variables(':root');
    const bad = PAIRS.filter(([fg, bg]) => !(contrast(v[fg], v[bg]) >= 4.5));
    expect(bad).toEqual([]);
    for (const fg of ['panel-ink', 'panel-muted', 'panel-accent']) expect(contrast(panel[fg], panel.panel)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps every colour in tokens.css', () => {
    const files: string[] = [];
    const walk = (dir: string) =>
      readdirSync(dir, { withFileTypes: true }).forEach((e) => {
        if (e.isDirectory()) return e.name === 'generated' ? undefined : walk(join(dir, e.name));
        if (/\.(tsx?|css)$/.test(e.name) && e.name !== 'tokens.css') files.push(join(dir, e.name));
      });
    walk('src');
    const typed = files.filter((f) => /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\(/.test(read(f)));
    expect(typed).toEqual([]);
  });

  it('switches to dark and remembers it', () => {
    render(<ThemeButton />);
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('fs:theme')).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }));
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('gives a ticket state its own pill colour', () => {
    render(<StatusPill status="in_progress" />);
    expect(screen.getByText('In progress').className).toContain('fs-state-in_progress');
  });
});

import { useState } from 'react';
import { setTheme, storedTheme } from '../lib/theme';
import { IconButton } from './Button';

export function ThemeButton() {
  const [theme, set] = useState(storedTheme);
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <IconButton
      icon={theme === 'dark' ? 'sun' : 'moon'}
      label={`Switch to ${next} mode`}
      aria-pressed={theme === 'dark'}
      onClick={() => {
        setTheme(next);
        set(next);
      }}
    />
  );
}

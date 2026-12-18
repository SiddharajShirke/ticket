import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { RuntimeConfigProvider } from '../../src/app/providers/runtimeConfig';
import { SessionProvider } from '../../src/app/providers/session';
import { useAuth } from '../../src/hooks/useAuth';
import { useRuntimeConfig } from '../../src/hooks/useRuntimeConfig';

const wrapper = ({ children }: { children: ReactNode }) => (
  <SessionProvider>
    <RuntimeConfigProvider>{children}</RuntimeConfigProvider>
  </SessionProvider>
);

describe('hooks', () => {
  it('useAuth starts logged out', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.status).toBe('anon');
    expect(result.current.role).toBeNull();
  });

  it('useRuntimeConfig is idle with empty values before login', () => {
    const { result } = renderHook(() => useRuntimeConfig(), { wrapper });
    expect(result.current).toMatchObject({ status: 'idle', flags: {}, languages: [], limits: {} });
  });
});

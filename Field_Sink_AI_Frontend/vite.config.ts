import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(() => {
  // Dev only: forward /api to a backend on another address, so the browser sees one origin (no CORS needed).
  const target = process.env.VITE_DEV_PROXY_TARGET;
  return {
    plugins: [react(), tailwindcss()],
    server: target ? { proxy: { '/api': { target, changeOrigin: false } } } : {},
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['tests/unit/setup.ts'],
      include: ['tests/unit/**/*.test.{ts,tsx}'],
      // Tests run in Node, where fetch needs an absolute URL.
      env: { VITE_API_URL: 'http://localhost' },
    },
  };
});

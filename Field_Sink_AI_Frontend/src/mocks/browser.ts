import { setupWorker } from 'msw/browser';
import { buildHandlers } from './handlers';

/** Starts mock mode in the browser. Called from main.tsx only when VITE_MOCK_MODE=true. */
export async function startMocking() {
  const worker = setupWorker(...buildHandlers());
  await worker.start({
    onUnhandledFrame: 'bypass',
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  });
}

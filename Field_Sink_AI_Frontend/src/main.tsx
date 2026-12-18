import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { applyTheme, storedTheme } from './lib/theme';
import { App } from './app/App';

async function boot() {
  applyTheme(storedTheme());
  // Mock mode answers the contract from contracts/fixtures. The mock code is only loaded when the flag is on.
  if (import.meta.env.VITE_MOCK_MODE === 'true') {
    const { startMocking } = await import('./mocks/browser');
    await startMocking();
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void boot();

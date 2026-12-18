import { setupServer } from 'msw/node';
import { buildHandlers } from './handlers';

/** Same handlers for Node (Vitest). */
export const server = setupServer(...buildHandlers());

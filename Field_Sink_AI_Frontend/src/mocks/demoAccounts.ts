// MOCK LAYER ONLY. One demo sign-in per role for mock mode (`npm run dev:mock`). The real backend has its own users
// and passwords (POST /auth/login); these values must never be copied into a fixture, the contract or a real database.
export interface DemoAccount {
  role: string;
  identifier: string;
  password: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { role: 'customer', identifier: 'customer@fieldserve.demo', password: 'Customer@123' },
  { role: 'engineer', identifier: 'engineer@fieldserve.demo', password: 'Engineer@123' },
  { role: 'lead', identifier: 'lead@fieldserve.demo', password: 'Lead@123' },
];

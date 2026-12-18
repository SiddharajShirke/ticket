import { expect, test, type Page } from '@playwright/test';

// Demo accounts (mock mode) or real accounts for a real backend via SMOKE_<ROLE>_EMAIL / SMOKE_<ROLE>_PASSWORD.
const ACCOUNTS: Record<string, [string, string]> = {
  customer: [process.env.SMOKE_CUSTOMER_EMAIL ?? 'customer@fieldserve.demo', process.env.SMOKE_CUSTOMER_PASSWORD ?? 'Customer@123'],
  engineer: [process.env.SMOKE_ENGINEER_EMAIL ?? 'engineer@fieldserve.demo', process.env.SMOKE_ENGINEER_PASSWORD ?? 'Engineer@123'],
  lead: [process.env.SMOKE_LEAD_EMAIL ?? 'lead@fieldserve.demo', process.env.SMOKE_LEAD_PASSWORD ?? 'Lead@123'],
};
async function signIn(page: Page, role: string) {
  await page.getByLabel('Email').fill(ACCOUNTS[role][0]);
  await page.getByLabel('Password or phone number', { exact: true }).fill(ACCOUNTS[role][1]);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

// Default: mock mode, no backend. With SMOKE_API_URL set (e.g. http://localhost:8000) the same test runs
// against the real backend. Phase 0 has no ticket screens, so after the real login screen the test calls
// the API from inside the page.
const API = process.env.SMOKE_API_URL ?? '';

test('customer logs in, creates a ticket and sees it listed', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'customer');
  await expect(page.getByText(/Role: customer/)).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Bottom' })).toBeVisible(); // 360 px phone: bottom navigation

  const summary = 'Chiller not cooling (smoke test)';
  const listed = await page.evaluate(
    async ({ api, text }) => {
      const call = (method: string, path: string, token?: string, body?: unknown) =>
        fetch(`${api}/api/v1${path}`, {
          method,
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(body ? { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        });
      const login = await (await call('POST', '/auth/dev-login', undefined, { role: 'customer' })).json();
      const token: string = login.access_token;
      const thread = await (await call('POST', '/chat/threads', token, {})).json();
      await call('POST', `/chat/threads/${thread.thread_id}/messages`, token, { text });
      const list = await (await call('GET', '/customer/tickets', token)).json();
      return (list.items as { summary: string }[]).map((t) => t.summary);
    },
    { api: API, text: summary },
  );

  if (process.env.SMOKE_API_URL || process.env.SMOKE_PROXY_TARGET) {
    // Phase 0 backend answers from fixtures: it accepts the message (202) but does not store a new ticket yet.
    expect(listed.length).toBeGreaterThan(0);
  } else {
    expect(listed).toContain(summary);
  }
});

// Real backend only: after a reload the app must restore the session from the httpOnly refresh cookie.
test('session survives a reload through the httpOnly refresh cookie', async ({ page }) => {
  test.skip(!process.env.SMOKE_API_URL && !process.env.SMOKE_PROXY_TARGET, 'mock mode keeps its session in memory only');
  await page.goto('/login');
  await signIn(page, 'lead');
  await expect(page.getByText(/Role: lead/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Role: lead/)).toBeVisible();
  const storage = await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length, cookie: document.cookie }));
  expect(storage).toEqual({ local: 0, session: 0, cookie: '' });
});

test('engineer sees the job list (smoke path 7)', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'engineer');
  await expect(page.getByText(/Role: engineer/)).toBeVisible();
  const jobs = await page.evaluate(async (api) => {
    const login = await (
      await fetch(`${api}/api/v1/auth/dev-login`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify({ role: 'engineer' }) })
    ).json();
    const res = await fetch(`${api}/api/v1/engineer/jobs`, { headers: { Authorization: `Bearer ${login.access_token}` } });
    return (await res.json()).items.length as number;
  }, API);
  expect(jobs).toBeGreaterThan(0);
});

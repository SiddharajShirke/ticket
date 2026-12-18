import { expect, test, type Page } from '@playwright/test';

// The redesign's promises, in mock mode: home, sign-in, redirect by role and the three dashboards, at phone and
// laptop width, light and dark. Skipped against a real backend (demo accounts differ there).
test.skip(!!(process.env.SMOKE_API_URL || process.env.SMOKE_PROXY_TARGET), 'mock mode only');

const ROLES = {
  customer: { password: 'Customer@123', home: '/customer', pages: ['/customer/tickets', '/customer/equipment', '/customer/tickets/t-1'] },
  engineer: { password: 'Engineer@123', home: '/engineer', pages: ['/engineer/board', '/engineer/profile', '/engineer/jobs/wo-1'] },
  lead: { password: 'Lead@123', home: '/lead', pages: ['/lead/board', '/lead/approvals', '/lead/escalations', '/lead/analytics', '/lead/knowledge', '/lead/team', '/lead/contacts', '/lead/settings', '/lead/tools', '/lead/tickets/t-1'] },
} as const;
const SIZES = { phone: { width: 360, height: 740 }, laptop: { width: 1366, height: 800 } };

async function signIn(page: Page, role: keyof typeof ROLES) {
  await page.getByLabel('Email').fill(`${role}@fieldserve.demo`);
  await page.getByLabel('Password or phone number', { exact: true }).fill(ROLES[role].password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(new RegExp(`${ROLES[role].home}$`));
}

const move = (page: Page, path: string) =>
  page.evaluate((p) => {
    history.pushState({}, '', p);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);

const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/** Visible controls smaller than a finger. */
const small = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, a[href], select, input:not([type=hidden]):not([type=file]):not([type=checkbox])')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.height < 43.5;
      })
      .map((e) => `${e.tagName} ${e.className}`),
  );

for (const [size, viewport] of Object.entries(SIZES))
  for (const theme of ['light', 'dark'])
    test.describe(`${size}, ${theme}`, () => {
      test.use({ viewport });
      test.beforeEach(async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem('fs:theme', t), theme);
      });

      test('home and sign-in fit the screen', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('heading', { name: 'Every repair, tracked to done.' })).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        expect(await sideways(page)).toBeLessThanOrEqual(0);
        await page.getByRole('link', { name: 'Start' }).click();
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
        expect(await sideways(page)).toBeLessThanOrEqual(0);
      });

      for (const role of Object.keys(ROLES) as (keyof typeof ROLES)[])
        test(`${role}: own dashboard, no way into another role's`, async ({ page }) => {
          await page.goto('/login');
          await signIn(page, role);
          for (const path of [ROLES[role].home, ...ROLES[role].pages]) {
            await move(page, path);
            await expect(page.getByRole('heading').first()).toBeVisible();
            await page.waitForTimeout(400);
            expect(await sideways(page), path).toBeLessThanOrEqual(0);
            if (size === 'phone') expect(await small(page), path).toEqual([]);
          }
          await move(page, '/'); // a signed-in person does not see the public page
          await expect(page).toHaveURL(new RegExp(`${ROLES[role].home}$`));
          for (const other of Object.values(ROLES).filter((r) => r.home !== ROLES[role].home)) {
            await move(page, other.home);
            await expect(page).toHaveURL(new RegExp(`${ROLES[role].home}$`));
          }
        });
    });

test('a signed-out visitor cannot open a dashboard', async ({ page }) => {
  for (const role of Object.values(ROLES)) {
    await page.goto(role.home);
    await expect(page).toHaveURL(/\/login$/);
  }
});

test('with reduced motion nothing moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const title = page.getByRole('heading');
  await expect(title).toBeVisible();
  expect(await title.textContent()).toBe('Every repair, tracked to done.'); // already complete, no decoding
  const painted = () =>
    page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some((v) => v !== 0));
  expect(await painted()).toBe(false);
  await page.goto('/login');
  await signIn(page, 'lead');
  const duration = await page.locator('.fs-card').first().evaluate((e) => parseFloat(getComputedStyle(e).transitionDuration));
  expect(duration).toBeLessThan(0.001);
});

import { expect, test, type Page } from '@playwright/test';

// The lead's Administration screens, used by clicking, against a real backend (needs a throwaway database: it adds data).
// Run with: SMOKE_PROXY_TARGET=http://localhost:8000 REAL_API_PASSWORD=<staff password> npx playwright test admin
const password = process.env.REAL_API_PASSWORD ?? '';
test.skip(!process.env.SMOKE_PROXY_TARGET, 'needs a running backend');
test.describe.configure({ mode: 'serial', timeout: 120_000 });
test.use({ actionTimeout: 15_000, viewport: { width: 1366, height: 800 }, isMobile: false, hasTouch: false });

const SHOTS = process.env.SHOTS_DIR;
const LEAD = 'rohan.deshpande.fieldserve-demo@example.invalid';

function watch(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`script: ${e.message}`));
  page.on('response', (r) => {
    const url = new URL(r.url());
    if (url.pathname.startsWith('/api/') && r.status() >= 400 && !url.pathname.endsWith('/auth/refresh')) problems.push(`${r.status()} ${r.request().method()} ${url.pathname}`);
  });
  return problems;
}

async function open(page: Page, menu: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(LEAD);
  await page.getByLabel('Password or phone number', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByLabel('Email')).toHaveCount(0);
  await page.getByRole('link', { name: menu }).first().click();
  await expect(page.getByRole('heading', { name: menu, level: 1 })).toBeVisible();
  await expect(page.getByText(/not available to your account|not enabled/)).toHaveCount(0);
}

const shot = async (page: Page, name: string) => SHOTS && (await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true }));
const dialog = (page: Page) => page.getByRole('dialog');

async function saveSetting(page: Page, reason: string, value?: string) {
  if (value !== undefined) await dialog(page).getByLabel('New value').fill(value);
  await dialog(page).getByLabel('Reason for the change').fill(reason);
  await dialog(page).getByRole('button', { name: 'Save change' }).click();
  await expect(dialog(page)).toHaveCount(0);
}

test('settings: switch learning on, change the threshold and a limit', async ({ page }) => {
  const problems = watch(page);
  await open(page, 'Settings');
  const learning = page.locator('.fs-settings-row', { hasText: 'flags.learning_enabled' });
  const turn = learning.getByRole('button', { name: /Turn (on|off)/ });
  const wasOn = (await turn.innerText()).includes('off');
  await turn.click();
  await saveSetting(page, 'clicked in the test');
  await expect(learning.getByText(wasOn ? 'Off' : 'On', { exact: true })).toBeVisible();
  if (wasOn) {
    await turn.click();
    await saveSetting(page, 'back on');
  }
  await page.getByRole('button', { name: 'Change threshold' }).click();
  await saveSetting(page, 'new threshold', '7500');
  await expect(page.getByText('7,500').first()).toBeVisible();
  const limit = page.locator('.fs-settings-row', { hasText: 'learning.probation_days' });
  await limit.getByRole('button', { name: 'Edit' }).click();
  await saveSetting(page, 'longer probation', '21');
  await expect(limit.getByText('21', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('7,500').first()).toBeVisible();
  await expect(page.getByText(`last changed ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`)).toBeVisible();
  await shot(page, 'admin-settings');
  expect(problems).toEqual([]);
});

test('team: add a person, edit them, add a certification', async ({ page }) => {
  const problems = watch(page);
  await open(page, 'Team & users');
  await page.getByRole('button', { name: 'Add user' }).click();
  await dialog(page).getByLabel('Full name').fill('Asha Testerson');
  await dialog(page).getByLabel('Role').selectOption('engineer');
  await dialog(page).getByLabel('Email').fill('asha.testerson@example.invalid');
  await dialog(page).getByRole('button', { name: 'Add user' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await page.getByRole('searchbox').or(page.getByPlaceholder('Search people')).first().fill('Asha');
  const person = page.getByRole('row', { name: /Asha Testerson/ });
  await expect(person).toBeVisible();
  await person.getByRole('button', { name: 'Edit' }).click();
  await dialog(page).getByLabel('Phone').fill('91-90000-00001');
  await dialog(page).getByRole('button', { name: 'Save changes' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(person.getByText('91-90000-00001')).toBeVisible();
  await page.getByPlaceholder('Search people').fill('');
  await page.getByRole('tab', { name: /Certifications/ }).click();
  const model = await page.locator('tbody code').first().innerText();
  await page.getByRole('button', { name: 'Add certification' }).click();
  const engineer = dialog(page).getByLabel('Engineer');
  const asha = await engineer.locator('option', { hasText: 'Asha Testerson' }).getAttribute('value');
  await engineer.selectOption(asha!);
  await dialog(page).getByLabel('Product model').fill(model);
  await dialog(page).getByLabel('Expires on').fill('2028-12-31');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByRole('row', { name: /Asha Testerson/ }).first()).toBeVisible();
  // an engineer who was already there: shown by name, and can be given a certification too
  await expect(page.getByRole('row', { name: /Sneha Kulkarni/ }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Add certification' }).click();
  const sneha = await engineer.locator('option', { hasText: 'Sneha Kulkarni' }).getAttribute('value');
  await engineer.selectOption(sneha!);
  await dialog(page).getByLabel('Product model').fill(model);
  await dialog(page).getByLabel('Expires on').fill('2028-11-30');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await shot(page, 'admin-team');
  expect(problems).toEqual([]);
});

test('contacts: add a contact and edit it', async ({ page }) => {
  const problems = watch(page);
  await open(page, 'Customer contacts');
  await page.getByRole('button', { name: 'Add contact' }).click();
  await dialog(page).getByLabel('Name').fill('Ravi Contacttest');
  await dialog(page).getByLabel('Email').fill('ravi.contacttest@example.invalid');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await page.getByPlaceholder('Search contacts').fill('Contacttest');
  const contact = page.getByRole('row', { name: /Ravi Contacttest/ });
  await expect(contact).toBeVisible();
  await contact.getByRole('button', { name: 'Edit' }).click();
  await dialog(page).getByLabel('Phone').fill('91-90000-00002');
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(contact.getByText('91-90000-00002')).toBeVisible();
  await shot(page, 'admin-contacts');
  expect(problems).toEqual([]);
});

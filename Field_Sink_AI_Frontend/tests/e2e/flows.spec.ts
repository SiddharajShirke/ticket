import { expect, test, type Page } from '@playwright/test';

// End-to-end flows in mock mode on a 360 px phone (playwright.config.ts). Mock data: src/mocks (fixtures + seed).
test.skip(!!process.env.SMOKE_API_URL || !!process.env.SMOKE_PROXY_TARGET, 'these flows use the mock demo data');

// Mock mode keeps the session in memory only, so move inside the app instead of reloading the page.
async function go(page: Page, path: string) {
  await page.evaluate((p) => {
    history.pushState({}, '', p);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
}

const ACCOUNTS: Record<string, [string, string]> = {
  customer: ['customer@fieldserve.demo', 'Customer@123'],
  engineer: ['engineer@fieldserve.demo', 'Engineer@123'],
  lead: ['lead@fieldserve.demo', 'Lead@123'],
};

// Role-based sign-in: type the account's credentials; the server's role decides the workspace.
async function loginAs(page: Page, role: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(ACCOUNTS[role][0]);
  await page.getByLabel('Password or phone number', { exact: true }).fill(ACCOUNTS[role][1]);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText(new RegExp(`Role: ${role}`))).toBeAttached();
}

test('engineer: start visit, write notes, review and confirm the AI log, finish job (customer notified in-app)', async ({ page }) => {
  await loginAs(page, 'engineer');
  await page.getByText('Pump tripping on high current at start-up').first().click();
  await page.getByRole('button', { name: 'Start visit' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: /Start visit/ }).click();
  await expect(page.getByText('Visit started').first()).toBeVisible();
  await page.getByRole('link', { name: /Finish job/ }).first().click();
  await page.getByLabel('What did you do on site?').fill('Replaced start capacitor; three test starts OK');
  await page.getByRole('button', { name: 'Generate visit log' }).click();
  await expect(page.getByRole('button', { name: 'Confirm visit log' })).toBeDisabled();
  await page.getByLabel(/I have reviewed this visit log/).check();
  await page.getByRole('button', { name: 'Confirm visit log' }).click();
  await page.getByRole('button', { name: 'Continue to sign-off' }).click();
  await page.getByRole('button', { name: 'Finish job', exact: true }).click();
  await expect(page.getByText("Waiting for the customer's review")).toBeVisible();
  // No OTP or email anywhere in the flow.
  await expect(page.getByLabel(/code/i)).toHaveCount(0);
});

test('customer: gets the review request in the app, rates and closes the ticket', async ({ page }) => {
  await loginAs(page, 'customer');
  await page.getByRole('button', { name: /Notifications/ }).click();
  await expect(page.getByText(/finished the job on ticket t-103/).first()).toBeVisible();
  await page.getByRole('button', { name: /Notifications/ }).click();
  await go(page, '/customer/tickets/t-103');
  await expect(page.getByText('What the engineer reported')).toBeVisible();
  await expect(page.getByLabel('Review deadline')).toContainText('Please respond by');
  await page.getByRole('button', { name: '5 stars' }).click();
  await page.getByLabel(/Your review/).fill('Fixed first time, thank you');
  await page.getByRole('button', { name: 'Submit review and close ticket' }).click();
  await expect(page.getByRole('heading', { name: 'Your review' })).toBeVisible();
  await expect(page.getByText('Ticket closed by you')).toBeVisible();
});

test('service lead: sees the auto-closed ticket flagged "customer response missing"', async ({ page }) => {
  await loginAs(page, 'lead');
  await go(page, '/lead/tickets/t-104');
  await expect(page.getByText('Flag: Customer response missing')).toBeVisible();
});

test("customer: reports that the fix didn't work (reason required)", async ({ page }) => {
  await loginAs(page, 'customer');
  await go(page, '/customer/tickets/t-103');
  await page.getByRole('button', { name: '2 stars' }).click(); // the review carries a rating (D-023)
  await page.getByRole('button', { name: "Fix didn't work" }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Send report' }).click();
  await expect(dialog.getByText('Please describe the problem.')).toBeVisible();
  await dialog.getByLabel(/What is still wrong/).fill('Reading drifts again after an hour');
  await dialog.getByRole('button', { name: 'Send report' }).click();
  await expect(page.getByText("Customer: fix didn't work").first()).toBeVisible();
});

test('sign-in: only email, password and Sign in; each demo account opens its own dashboard', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('button', { name: /Continue as|Send code|Fill/ })).toHaveCount(0);
  await loginAs(page, 'engineer');
  await expect(page).toHaveURL(/\/engineer/);
});

test('service lead: approve a costly work order with confirmation', async ({ page }) => {
  await loginAs(page, 'lead');
  await go(page, '/lead/approvals');
  await page.getByText('Pump motor replacement requested after burn-out').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Approve' }).click();
  await page.getByRole('dialog').last().getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByText(/recorded in the audit log/)).toBeVisible();
});

test('service lead reaches the former Admin screens; there is no admin route', async ({ page }) => {
  await loginAs(page, 'lead');
  await go(page, '/lead/settings');
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await go(page, '/admin');
  await expect(page.getByRole('heading', { name: 'Settings' })).toHaveCount(0);
});

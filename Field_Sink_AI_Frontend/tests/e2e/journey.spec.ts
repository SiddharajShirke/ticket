import { expect, test, type Page } from '@playwright/test';

// The whole journey through the screens against a real backend, then every screen of every role.
// Needs a fresh database started with SEED_SAMPLE_STATES=false, so the engineer has only this job.
// Run with: SMOKE_PROXY_TARGET=http://localhost:8000 REAL_API_PASSWORD=<staff password> npm run test:e2e
const password = process.env.REAL_API_PASSWORD ?? '';
test.skip(!process.env.SMOKE_PROXY_TARGET, 'needs a running backend');
test.describe.configure({ mode: 'serial', timeout: 180_000 });
test.use({ actionTimeout: 20_000 });

const SHOTS = process.env.SHOTS_DIR;
const CUSTOMER = ['sunil.naidu.westerngateway@example.invalid', '91-90000-74989'];
const LEAD = 'rohan.deshpande.fieldserve-demo@example.invalid';
let ticketId = '';

/** Every API call that failed and every script error, so a broken screen cannot pass quietly. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`script: ${e.message}`));
  page.on('response', (r) => {
    const url = new URL(r.url());
    if (url.pathname.startsWith('/api/') && r.status() >= 400 && !url.pathname.endsWith('/auth/refresh')) problems.push(`${r.status()} ${r.request().method()} ${url.pathname}`);
  });
  return problems;
}

async function shot(page: Page, name: string) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
}

async function signIn(page: Page, email: string, secret: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password or phone number', { exact: true }).fill(secret);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByLabel('Email')).toHaveCount(0);
}

/** Moves inside the app, the way a link does. */
async function go(page: Page, path: string) {
  await page.evaluate((p) => {
    history.pushState({}, '', p);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
}

async function say(page: Page, text: string) {
  await page.getByLabel('Describe the problem').fill(text);
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByLabel('The assistant is typing')).toHaveCount(0);
  await expect(page.getByLabel('Describe the problem')).toBeEnabled();
  await page.waitForTimeout(400);
}

// A critical job outside shift hours goes to the lead, so the lead first makes the whole day shift time.
test.beforeAll(async ({ playwright }, info) => {
  const api = await playwright.request.newContext({ baseURL: info.project.use.baseURL });
  const login = await api.post('/api/v1/auth/login', { data: { email: LEAD, password }, headers: { 'Idempotency-Key': 'set-hours' } });
  const headers = { Authorization: `Bearer ${(await login.json()).access_token}` };
  for (const [key, value] of [['assignment.shift_start', '00:00'], ['assignment.shift_end', '23:59']]) {
    const set = await api.put(`/api/v1/admin/config/${key}`, { data: { value }, headers: { ...headers, 'Idempotency-Key': key } });
    expect(set.status(), `set ${key}`).toBe(200);
  }
  await api.dispose();
});

let picture: Buffer; // a real image to upload

test('customer reports a fault, answers the questions and adds a photo', async ({ page }) => {
  const problems = watch(page);
  await signIn(page, CUSTOMER[0], CUSTOMER[1]);
  await say(page, '64DV-0825 is not working, it shows error E202');
  for (const answer of ['The belt does not move and a beep sounds, since this morning', 'no', 'there was a power cut', 'yes']) {
    if (await page.getByRole('link', { name: /Track ticket/ }).count()) break;
    await say(page, answer);
  }
  const link = page.getByRole('link', { name: /Track ticket/ });
  await expect(link).toBeVisible();
  ticketId = (await link.getAttribute('href'))!.split('/').pop()!;

  await page.getByRole('button', { name: 'Add a photo' }).click();
  await page.getByRole('checkbox').check();
  picture = await page.screenshot();
  const stored = page.waitForResponse((r) => new URL(r.url()).pathname.endsWith('/api/v1/uploads') && r.request().method() === 'POST');
  await page.getByLabel('Choose photos').setInputFiles({ name: 'fault.png', mimeType: 'image/png', buffer: picture });
  await expect(page.getByRole('button', { name: /Remove/ })).toBeVisible();
  expect((await stored).status()).toBe(201); // a person waits for the photo to be sent before opening the ticket
  await shot(page, '1-chat');

  await go(page, `/customer/tickets/${ticketId}`);
  await expect(page.getByText('What the customer told us')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Photo on this ticket' })).toBeVisible();
  await shot(page, '2-ticket');
  await go(page, '/customer/equipment');
  await expect(page.getByText('64DV-0825')).toBeVisible();
  await go(page, '/customer/tickets');
  await expect(page.getByText(ticketId).first()).toBeVisible();
  expect(problems).toEqual([]);
});

let engineer = '';

test('the engineer accepts, asks Copilot, does the visit and finishes the job', async ({ page, playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL }); // its cookies stay out of the browser
  test.setTimeout(180_000);
  // The job is offered to one engineer: find which.
  const asLead = await api.post('/api/v1/auth/login', { data: { email: LEAD, password }, headers: { 'Idempotency-Key': 'find-lead' } });
  const users = await api.get('/api/v1/admin/users?role=engineer&limit=100', { headers: { Authorization: `Bearer ${(await asLead.json()).access_token}` } });
  const engineers = ((await users.json()).items as { role: string; email: string }[]).filter((u) => u.role === 'engineer').map((u) => u.email);
  // Triage runs in the background, so the offer may arrive a few seconds after the ticket.
  for (let round = 0; round < 15 && !engineer; round++) {
    for (const email of engineers) {
      const login = await api.post('/api/v1/auth/login', { data: { email, password }, headers: { 'Idempotency-Key': `${email}-${round}` } });
      if (!login.ok()) continue;
      const jobs = await api.get('/api/v1/engineer/jobs', { headers: { Authorization: `Bearer ${(await login.json()).access_token}` } });
      if (((await jobs.json()).items as { ticket_id: string }[]).some((j) => j.ticket_id === ticketId)) {
        engineer = email;
        break;
      }
    }
    if (!engineer) await page.waitForTimeout(2000);
  }
  expect(engineer, 'an engineer was offered the job').not.toBe('');

  const problems = watch(page);
  await signIn(page, engineer, password);
  await shot(page, '3-jobs');
  // The offer is under Today or Upcoming, depending on when the job is booked.
  const accept = page.getByRole('button', { name: 'Accept job' });
  await expect(page.getByRole('tab', { name: /Upcoming/ })).toBeVisible();
  await page.waitForTimeout(1000);
  if (!(await accept.count())) await page.getByRole('tab', { name: /Upcoming/ }).click();
  await shot(page, '3b-jobs');
  await page.getByRole('button', { name: 'Accept job' }).first().click();
  await page.waitForTimeout(1000);
  await expect(page.getByRole('button', { name: 'Accept job' })).toHaveCount(0);
  await page.getByRole('tab', { name: /Today|Upcoming/ }).filter({ hasText: '1' }).click();
  await page.getByRole('link', { name: /64DV-0825/ }).first().click();
  await expect(page.getByText('What the customer told us')).toBeVisible();
  await shot(page, '4-job');

  await page.getByRole('link', { name: 'Ask Copilot', exact: true }).click();
  await page.getByRole('textbox', { name: 'Ask Copilot' }).fill('Which parts do I need and are they in stock?');
  await page.getByRole('textbox', { name: 'Ask Copilot' }).press('Enter');
  await expect(page.getByLabel('Copilot is typing')).toHaveCount(0);
  await expect(page.getByText(/in stock: \d+/).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 'no sideways scroll').toBeLessThanOrEqual(0);
  await expect(page.getByText(/E202/).first()).toBeVisible();
  await shot(page, '5-copilot');
  await page.getByRole('button', { name: 'Start the visit' }).last().click();
  await expect(page.getByRole('button', { name: 'Start the visit: done' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to job' }).click();

  await page.getByRole('link', { name: /Finish job/ }).first().click();
  await page.getByLabel('What did you do on site?').fill('Replaced the detector board and ran three test bags.');
  await page.getByRole('button', { name: 'Generate visit log' }).click();
  await page.getByLabel('Root cause', { exact: true }).fill('Failed detector board');
  await page.getByLabel(/I have reviewed this visit log/).check();
  await page.getByRole('button', { name: 'Confirm visit log' }).click();
  await page.getByLabel(/I agree that these photos/).check();
  await page.locator('input[aria-label="Take photo"]').setInputFiles({ name: 'after.png', mimeType: 'image/png', buffer: picture });
  await expect(page.getByRole('button', { name: 'Remove after.png' })).toBeVisible();
  await page.getByLabel('Asset QR code or serial number').fill('64DV-0825');
  await page.getByRole('button', { name: 'Check code' }).click();
  await expect(page.getByRole('button', { name: 'Machine confirmed' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue to sign-off' }).click();
  await page.getByRole('button', { name: 'Finish job', exact: true }).click();
  await expect(page.getByText("Waiting for the customer's review")).toBeVisible();
  await shot(page, '6-finished');
  expect(problems).toEqual([]);
});

test('customer reviews the work and closes the ticket', async ({ page, browser }) => {
  const problems = watch(page);
  const lead = await (await browser.newContext()).newPage();
  await signIn(lead, LEAD, password);
  await go(lead, `/lead/tickets/${ticketId}`);
  await expect(lead.getByText('Ticket 360')).toBeVisible();
  await signIn(page, CUSTOMER[0], CUSTOMER[1]);
  await go(page, `/customer/tickets/${ticketId}`);
  await expect(page.getByText('What the engineer reported')).toBeVisible();
  await expect(page.getByText('Replaced the detector board').first()).toBeVisible();
  await shot(page, '7-review');
  await page.getByRole('button', { name: '5 stars' }).click();
  await page.getByLabel(/Your review/).fill('Fixed the same day, thank you');
  await page.getByRole('button', { name: 'Submit review and close ticket' }).click();
  await expect(page.getByText('Ticket closed by you')).toBeVisible();
  await shot(page, '8-closed');
  await expect(lead.getByText('Closed', { exact: true }).first(), 'the lead sees it without reloading').toBeVisible({ timeout: 30_000 });
  await go(lead, '/lead');
  await expect(lead.getByText('Jobs closed')).toBeVisible();
  await shot(lead, '8b-lead-updated');
  await lead.context().close();
  expect(problems).toEqual([]);
});

test('every lead screen opens without errors', async ({ page }) => {
  const problems = watch(page);
  await signIn(page, LEAD, password);
  for (const path of ['/lead', '/lead/analytics', '/lead/board', '/lead/approvals', '/lead/escalations', '/lead/knowledge', '/lead/learning', '/lead/team', '/lead/contacts', '/lead/settings', `/lead/tickets/${ticketId}`]) {
    await go(page, path);
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(700);
    await shot(page, `lead${path.replace(/\//g, '-').replace(ticketId, 'ticket')}`);
    await expect(page.getByText(/Could not load|Something went wrong|No access/i), path).toHaveCount(0);
  }
  await expect(page.getByText('What the customer told us')).toBeVisible();
  expect(problems).toEqual([]);
});

test('the Learning page counts the Copilot answers and shows the fast path', async ({ page }) => {
  const problems = watch(page);
  await signIn(page, LEAD, password);
  await go(page, '/lead/learning');
  await expect(page.getByRole('heading', { name: 'Learning' })).toBeVisible();
  await expect(page.getByText(/The fast path is (on|off)/)).toBeVisible();
  await expect(page.getByText(/Job records only|Manuals|Proven fix/).first()).toBeVisible();  // the engineer asked Copilot
  await expect(page.getByText(/Duplicate threshold/)).toBeVisible();
  await shot(page, 'lead-learning');
  expect(problems).toEqual([]);
});

test('the engineer job board opens without errors', async ({ page }) => {
  const problems = watch(page);
  await signIn(page, engineer, password);
  for (const path of ['/engineer', '/engineer/board', '/engineer/profile']) {
    await go(page, path);
    await page.waitForTimeout(1200);
    await shot(page, path.slice(1).replace(/\//g, '-'));
    await expect(page.getByText(/Could not load|Something went wrong/i), path).toHaveCount(0);
  }
  expect(problems).toEqual([]);
});

test('a document the lead uploads is processed and listed', async ({ page }) => {
  const problems = watch(page);
  await signIn(page, LEAD, password);
  await go(page, '/lead/knowledge');
  await page.getByLabel('Title').fill('Detector board field note');
  await page.getByLabel('Product model id').fill('field-note');
  await page.getByLabel('File').setInputFiles({ name: 'note.md', mimeType: 'text/markdown', buffer: Buffer.from('# Detector board\nReseat the ribbon cable before replacing the detector board.') });
  await page.getByRole('button', { name: 'Upload', exact: true }).click();
  await expect(page.getByRole('cell', { name: /Detector board field note/ })).toBeVisible({ timeout: 45_000 });
  await shot(page, '9-knowledge');
  expect(problems).toEqual([]);
});

/** A one-page PDF with a few lines of text, written by hand. */
function tinyPdf(lines: string[]): Buffer {
  const ops = lines.map((line, i) => `BT /F1 ${i === 0 ? 14 : 10} Tf 1 0 0 1 60 ${i === 0 ? 782 : 752 - i * 16} Tm (${line}) Tj ET`).join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${ops.length} >>\nstream\n${ops}\nendstream`,
  ];
  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const table = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

test('the lead uploads a PDF for certified engineers, and a broken PDF shows why it failed', async ({ page }) => {
  const problems = watch(page);
  await signIn(page, LEAD, password);
  await go(page, '/lead/knowledge');
  const uploads = page.getByRole('list', { name: 'Uploads' });

  await page.getByLabel('Title').fill('High voltage bulletin');
  await page.getByLabel('Product model id').fill('field-note');
  await page.getByLabel('Who may read it').selectOption('restricted');
  await page.getByLabel('Certificates needed (optional)').fill('C-HV');
  await page.getByLabel('File').setInputFiles({ name: 'hv.pdf', mimeType: 'application/pdf', buffer: tinyPdf(['High voltage service', 'Discharge the capacitor bank before opening the tank.']) });
  await page.getByRole('button', { name: 'Upload', exact: true }).click();
  const good = uploads.getByRole('listitem').filter({ hasText: 'High voltage bulletin' });
  await expect(async () => {
    await page.getByRole('button', { name: 'Refresh' }).last().click();
    await expect(good.getByText('Loaded')).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 60_000 });
  await expect(good.getByText(/passages written/)).toBeVisible();

  await page.getByLabel('Title').fill('Broken manual');
  await page.getByLabel('Product model id').fill('field-note');
  await page.getByLabel('File').setInputFiles({ name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nnot really a pdf\n%%EOF\n') });
  await page.getByRole('button', { name: 'Upload', exact: true }).click();
  const bad = uploads.getByRole('listitem').filter({ hasText: 'Broken manual' });
  await expect(async () => {
    await page.getByRole('button', { name: 'Refresh' }).last().click();
    await expect(bad.getByText('Failed', { exact: true })).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 60_000 });
  await expect(bad.getByText(/Failed at/)).toContainText('parse');
  await bad.getByRole('button', { name: 'Retry' }).click();
  await expect(uploads.getByRole('listitem').filter({ hasText: 'Broken manual' }).first()).toBeVisible();
  await shot(page, '9b-uploads');
  expect(problems).toEqual([]);
});

test('the lead replaces, removes and restores a document', async ({ page }) => {
  const problems = watch(page);
  await signIn(page, LEAD, password);
  await go(page, '/lead/knowledge');
  await page.getByPlaceholder('Search documents').fill('Detector board field note');
  const row = page.getByRole('row').filter({ hasText: 'Detector board field note' });

  await row.getByRole('button', { name: 'Replace' }).click();
  await expect(page.getByText('Replacing Detector board field note')).toBeVisible();
  await page.getByLabel('File').setInputFiles({ name: 'note.md', mimeType: 'text/markdown', buffer: Buffer.from('# Detector board\nCheck the ribbon cable latch, then reseat the cable.') });
  await page.getByRole('button', { name: 'Upload new version' }).click();
  await expect(async () => {
    await page.getByRole('button', { name: 'Refresh' }).first().click();
    await expect(row.getByRole('cell', { name: 'Version 2', exact: true })).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 60_000 });

  await row.getByRole('button', { name: 'Remove' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
  await expect(row.getByRole('button', { name: 'Restore' })).toBeVisible();
  await row.getByRole('button', { name: 'Restore' }).click();
  await expect(row.getByRole('button', { name: 'Remove' })).toBeVisible();
  await shot(page, '9c-replace-remove');
  expect(problems).toEqual([]);
});

test('a fault with no code goes to the lead, who sends it to an engineer', async ({ page }) => {
  const problems = watch(page);
  await signIn(page, CUSTOMER[0], CUSTOMER[1]);
  await say(page, '64DV-0825 makes a strange rattling sound');
  for (const answer of ['Since yesterday, it rattles while running', 'no', 'working partly', 'no', 'no', 'yes']) {
    if (await page.getByRole('link', { name: /Track ticket/ }).count()) break;
    await say(page, answer);
  }
  const link = page.getByRole('link', { name: /Track ticket/ });
  await expect(link).toBeVisible();
  const id = (await link.getAttribute('href'))!.split('/').pop()!;
  expect(id).not.toBe(ticketId);

  await page.context().clearCookies();
  await signIn(page, LEAD, password);
  await go(page, `/lead/tickets/${id}`);
  await page.getByRole('button', { name: 'Send to an engineer' }).click({ timeout: 45_000 });
  await expect(page.getByRole('button', { name: 'Send to an engineer' })).toHaveCount(0);
  await shot(page, '10-dispatched');
  expect(problems).toEqual([]);
});

test('the lead runs a tool once per key, and the engineer is refused', async ({ page }) => {
  await signIn(page, LEAD, password);
  await go(page, '/lead/tool-gateway');
  await page.getByLabel('Tool').selectOption('create_ticket');
  const input = JSON.stringify({ customer_id: 'CUS-001', asset_id: 'AST-0001', summary: 'Tool gateway demo' });
  await page.getByLabel('Input (JSON)').fill(input);
  await page.getByRole('button', { name: 'Execute tool' }).click();
  await expect(page.getByText('HTTP 200')).toBeVisible();
  await page.getByRole('button', { name: 'Execute tool' }).click();
  await expect(page.getByText(/repeat: first answer returned/)).toBeVisible();
  await shot(page, '11-tool-gateway');

  await page.context().clearCookies();
  await signIn(page, engineer, password);
  await go(page, '/engineer/tool-gateway');
  await page.getByLabel('Tool').selectOption('create_ticket');
  await page.getByLabel('Input (JSON)').fill(input);
  await page.getByRole('button', { name: 'Execute tool' }).click();
  await expect(page.getByText('HTTP 403')).toBeVisible();
});

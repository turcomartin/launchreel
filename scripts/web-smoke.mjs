#!/usr/bin/env node
// Browser smoke test of the web flow, as a customer on a phone.
// Needs: Postgres migrated, `pnpm web` (or next start), `pnpm worker`, the fixture site,
// CAPTURE_ALLOW_PRIVATE=1, no SMTP_URL, NODE_ENV != production for the web (dev link on /check-email).
//
//   node scripts/web-smoke.mjs [base url] [site url] [screenshots folder]
import fs from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.argv[2] || 'http://localhost:3000';
const SITE = process.argv[3] || 'http://127.0.0.1:4321/';
const OUT = process.argv[4] || '.data/smoke';
fs.mkdirSync(OUT, { recursive: true });
const email = `smoke-${Date.now()}@launchreel.test`;
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
const page = await ctx.newPage();
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png`, fullPage: true });

// 1. Landing: a bad URL gives an error and keeps the form values.
await page.goto(BASE);
await page.fill('input[name=url]', 'ftp://example.com/file');
await page.fill('input[name=email]', email);
await page.check('input[name=rights]');
await page.click('button[type=submit]');
await page.waitForSelector('.error');
check('bad URL is refused with a message', (await page.textContent('.error')).includes('only http and https'), (await page.textContent('.error')).trim());
check('the form keeps the email after an error', (await page.inputValue('input[name=email]')) === email);

// 2. Submit a good URL: the job waits for the email confirmation.
await page.fill('input[name=url]', SITE);
await page.check('input[name=rights]');
await shot('1-landing');
await page.click('button[type=submit]');
await page.waitForURL('**/check-email**');
await shot('2-check-email');
const link = await page.getAttribute('.note a', 'href');
check('check-email page shows the dev link (no SMTP)', !!link);

// 3. A page of the job needs a login.
const anon = await (await browser.newContext()).newPage();
const r = await anon.goto(`${BASE}/dashboard`);
check('dashboard redirects an anonymous visitor to /login', r.url().includes('/login'));

// 4. Open the magic link: session + the job starts.
await page.goto(link);
await page.waitForURL('**/jobs/**');
const jobUrl = page.url();
check('magic link logs in and opens the job page', /\/jobs\/[0-9a-f-]{36}$/.test(jobUrl));
const again = await anon.goto(link);
check('the magic link works once', again.url().includes('/login'));

// 5. Wait for the 2 ideas.
await page.waitForSelector('form.card', { timeout: 120000 });
await shot('3-choose-idea');
check('2 ideas are shown', (await page.locator('form.card').count()) === 2);

// 6. Another account cannot see this job.
const other = await browser.newContext();
const op = await other.newPage();
await op.goto(`${BASE}/login`);
await op.fill('input[name=email]', `other-${Date.now()}@launchreel.test`);
await op.click('button[type=submit]');
await op.waitForURL('**/check-email**');
await op.goto(await op.getAttribute('.note a', 'href'));
const forbidden = await op.goto(jobUrl);
check('another account gets 404 for this job', forbidden.status() === 404);
const api = await op.goto(`${jobUrl.replace('/jobs/', '/api/jobs/')}`);
check('another account gets 404 from the job API', api.status() === 404);

// 7. Choose idea A and wait for the reel.
await page.click('form.card >> nth=0 >> button');
await page.waitForSelector('ol.steps li.now', { timeout: 30000 });
await shot('4-working');
await page.waitForSelector('video', { timeout: 600000 });
await shot('5-ready');
const href = await page.getAttribute('a.btn[href*="/api/files/"], a.btn[href*="digitaloceanspaces"]', 'href');
const full = await ctx.request.get(href);
check('download link answers 200 with video/mp4', full.status() === 200 && full.headers()['content-type'] === 'video/mp4', `${(await full.body()).length} bytes`);
check('download link sets a file name', /attachment; filename=".+\.mp4"/.test(full.headers()['content-disposition'] ?? ''));
const part = await ctx.request.get(href, { headers: { range: 'bytes=0-99' } });
check('range request answers 206 (video seek works)', part.status() === 206 && (await part.body()).length === 100);
const tampered = await anon.request.get(href.replace(/sig=[0-9a-f]{6}/, 'sig=000000'));
check('a link with a changed signature answers 404', tampered.status() === 404);

// 8. Dashboard.
await page.goto(`${BASE}/dashboard`);
await shot('6-dashboard');
check('dashboard lists the reel as Ready', (await page.textContent('table')).includes('Ready'));

await browser.close();
const failed = results.filter((x) => !x.ok).length;
console.log(`\n${results.length - failed} PASS, ${failed} FAIL. Screenshots: ${OUT}`);
process.exit(failed ? 1 : 0);

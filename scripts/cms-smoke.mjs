/**
 * Local smoke test for the content manager. Requires the dev server running:
 *   npm run dev -- --port 5199
 *   node scripts/cms-smoke.mjs
 */
import { chromium } from '@playwright/test';

const base = process.env.CMS_URL ?? 'http://127.0.0.1:5199';
const password = process.env.CMS_PASSWORD;
if (!password) throw new Error('Set CMS_PASSWORD (same value as .env.local).');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('pageerror', error => errors.push(error.message));

await page.goto(base + '/admin', { waitUntil: 'networkidle' });
await page.getByRole('heading', { name: 'Sign in' }).waitFor({ timeout: 15000 });
await page.screenshot({ path: '/tmp/cms-login.png' });
await page.getByLabel('Password').fill(password);
await page.getByRole('button', { name: 'Continue' }).click();
await page.getByRole('heading', { name: 'Projects' }).waitFor({ timeout: 15000 });
await page.screenshot({ path: '/tmp/cms-projects.png' });

for (const section of ['Profile', 'Services', 'Pages & SEO', 'AI Chat']) {
  await page.getByRole('button', { name: section, exact: true }).click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: '/tmp/cms-' + section.toLowerCase().replace(/[^a-z]+/g, '-') + '.png' });
}

console.log(errors.length ? 'Console errors:\n' + errors.join('\n') : 'No console errors.');
await browser.close();

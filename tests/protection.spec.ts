import { expect, test } from '@playwright/test';

test('a mirrored build points to the official site without loading admin', async ({ page, baseURL }) => {
  const requests: string[] = [];
  await page.route('https://mirror.invalid/**', async route => {
    const url = new URL(route.request().url());
    requests.push(url.pathname);
    const response = await route.fetch({ url: new URL(url.pathname, baseURL).href });
    await route.fulfill({ response });
  });
  await page.goto('https://mirror.invalid/admin');
  await expect(page.locator('body > a')).toHaveAttribute('href', 'https://arklabs.my.id/');
  await expect(page.locator('input')).toHaveCount(0);
  expect(requests.some(path => path.startsWith('/assets/Admin-') && path.endsWith('.js'))).toBe(false);
});

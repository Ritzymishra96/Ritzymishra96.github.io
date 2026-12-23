import { test, expect } from '@playwright/test';
for (const path of ['/', '/projects', '/blog', '/blog/first-post']) {
  test(`${path} loads and internal links work`, async ({ page, request }) => {
    expect((await page.goto(path)).ok()).toBeTruthy();
    await expect(page.locator('h1')).toBeVisible();
    for (const link of await page.locator('a[href^="/"]').all()) {
      expect((await request.get(await link.getAttribute('href'))).ok()).toBeTruthy();
    }
  });
}

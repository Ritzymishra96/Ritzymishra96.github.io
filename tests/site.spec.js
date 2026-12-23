import { test, expect } from '@playwright/test';

const pages = [
  '/',
  '/projects',
  '/blog',
  '/blog/first-post',
  '/blog/how-ai-is-accelerating-the-automation-ecosystem',
];

for (const path of pages) {
  test(`${path} loads and its internal links resolve`, async ({ page, request }) => {
    const response = await page.goto(path);
    expect(response?.ok()).toBeTruthy();
    await expect(page.locator('main h1')).toBeVisible();

    for (const link of await page.locator('a[href^="/"]').all()) {
      const href = await link.getAttribute('href');
      expect(href).toBeTruthy();
      expect((await request.get(href)).ok()).toBeTruthy();
    }
  });
}

test('home communicates the role and verified stats without publishing a phone number', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Ritesh Kumar', level: 1 })).toBeVisible();
  await expect(page.getByText('Test automation engineer', { exact: false }).first()).toBeVisible();
  await expect(page.locator('[data-count="200"]')).toContainText('200+');
  await expect(page.locator('[data-count="4"]')).toContainText('4');
  await expect(page.getByText('400+', { exact: false })).toHaveCount(0);
  await expect(page.getByText('+91 86690 16698')).toHaveCount(0);
  await expect(page.getByRole('img', { name: /test run changes from pending to passed/i })).toBeVisible();
});

test('the SVG test run animates and stats count up when revealed', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const stat = page.locator('[data-count="200"]');
  await stat.evaluate((element) => {
    window.__statValues = [];
    new MutationObserver(() => window.__statValues.push(element.textContent))
      .observe(element, { childList: true, characterData: true, subtree: true });
    element.textContent = 'waiting';
  });
  await stat.scrollIntoViewIfNeeded();
  await expect(stat).toHaveText('200+', { timeout: 3000 });
  const intermediateValues = await page.evaluate(() =>
    window.__statValues.filter((value) => /^\d+\+$/.test(value) && value !== '0+' && value !== '200+'),
  );
  expect(intermediateValues.length).toBeGreaterThan(0);
  await expect.poll(() => page.locator('.run-pending').first().evaluate((element) =>
    getComputedStyle(element).animationName,
  )).toBe('run-pending');
});

test('theme toggle is keyboard accessible and persists the chosen theme', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Toggle color theme' });
  const initialTheme = await page.locator('html').getAttribute('data-theme');
  await toggle.focus();
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Enter');
  const changedTheme = initialTheme === 'dark' ? 'light' : 'dark';
  await expect(page.locator('html')).toHaveAttribute('data-theme', changedTheme);
  await expect(toggle).toHaveAttribute('aria-pressed', String(changedTheme === 'dark'));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', changedTheme);
});

test('project filters expose the selected technology accessibly', async ({ page }) => {
  await page.goto('/projects');
  const filter = page.getByRole('button', { name: 'Playwright' });
  await filter.click();
  await expect(filter).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-project-card]')).toBeVisible();
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(page.locator('[data-project-card]')).toBeVisible();
});

test('the moving tools strip can be paused with the keyboard', async ({ page }) => {
  await page.goto('/');
  const toggle = page.locator('[data-tool-toggle]');
  await expect(toggle).toHaveAccessibleName('Pause tools');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAccessibleName('Resume tools');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.tool-track')).toHaveClass(/is-paused/);
});

test('article search filters results and provides an empty state', async ({ page }) => {
  await page.goto('/blog');
  const search = page.getByRole('searchbox', { name: 'Search articles' });
  await search.fill('accelerating');
  await expect(page.locator('[data-article-card]').filter({ hasText: 'How AI Is Accelerating' })).toBeVisible();
  await expect(page.locator('[data-article-card]').filter({ hasText: 'Why I am moving' })).toBeHidden();
  await expect(page.locator('[data-article-count]')).toHaveText('Showing 1 article');
  await search.fill('no matching article');
  await expect(page.locator('[data-article-empty]')).toBeVisible();
  await search.clear();
  await expect(page.locator('[data-article-empty]')).toBeHidden();
});

test('reduced motion keeps content visible and disables long animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('[data-reveal]').first()).toBeVisible();
  const animationDuration = await page.locator('main').evaluate((element) =>
    Number.parseFloat(getComputedStyle(element).animationDuration),
  );
  expect(animationDuration).toBeLessThan(0.01);
});

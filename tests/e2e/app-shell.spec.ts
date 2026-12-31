import { test, expect } from '@playwright/test';

test.describe('App Shell & Responsividade', () => {
  test('carrega o portal inicial sem erros fatais nem overflow horizontal', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', err => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page).toHaveTitle(/WikiWazzimaGiygg/i);
    await expect(page.locator('#root')).toBeVisible();
    await expect(page.locator('main')).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasHorizontalOverflow).toBe(false);
    expect(pageErrors).toEqual([]);
  });

  test('alterna modo escuro e claro via atalho global Alt+D', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main')).toBeVisible();

    const initiallyDark = await page.evaluate(() =>
      document.documentElement.classList.contains('dark')
    );

    await page.keyboard.press('Alt+d');
    await expect
      .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(!initiallyDark);

    await page.keyboard.press('Alt+d');
    await expect
      .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(initiallyDark);
  });
});

import { test, expect } from '@playwright/test';

test.describe('Navegação, Atalhos e Acessibilidade', () => {
  test('declara idioma pt-BR, landmarks semânticos e abre/fecha modal de atalhos', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();

    await page.keyboard.press('?');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('navega para páginas especiais via hash sem exigir credenciais reais', async ({ page }) => {
    await page.goto('/#/wiki/Especial:Versão');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('main')).toContainText(/WikiWazzimaGiygg|Versão|WZM/i);

    await page.goto('/#/wiki/Especial:Aplicativo');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('main')).toContainText(/Aplicativo|PWA|Instalar|Offline/i);
  });
});

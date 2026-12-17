import { expect, test } from '@playwright/test';

test('a página inicial mostra o título do app', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Campanha RPG' })).toBeVisible();
});

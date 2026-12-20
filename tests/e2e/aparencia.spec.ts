import { expect, test, type Page } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, sessaoLocal } from './supabaseLocal';
import { irPara } from './navegacao';

// UI.9: era visual e modo sóbrio na seção Aparência da aba Sistema. A era vira
// data-era no <html>, o modo sóbrio vira data-sobrio, e a preferência volta do
// banco (preferencias_usuario) depois de recarregar.

const EMAIL = envLocal('UNI_EMAIL');

async function abrirSistema(page: Page) {
  const sessao = await sessaoLocal(EMAIL!);
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(sessao)],
  );
  await page.goto('/');
  await irPara(page, 'Sistema');
  await expect(page.getByRole('heading', { name: 'Aparência' })).toBeVisible({ timeout: 30_000 });
}

// Joia do canto da moldura (F14.2): vem da era e some no modo sóbrio.
function moldura(page: Page) {
  return page.locator('.sistema-secao').first().evaluate((el) => getComputedStyle(el, '::before').backgroundImage);
}

test('aparência: troca a era, liga o modo sóbrio e mantém depois de recarregar', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !EMAIL, 'Supabase local ou UNI_EMAIL não configurado.');
  await abrirSistema(page);

  const html = page.locator('html');
  const medieval = page.getByRole('radio', { name: /^Medieval/ });
  const cosmica = page.getByRole('radio', { name: /^Cósmica/ });
  const sobrio = page.getByRole('checkbox', { name: /^Modo sóbrio/ });
  const salvo = page.getByRole('status').filter({ hasText: 'Aparência salva.' });

  try {
    // Começa no padrão, para o teste ser reexecutável.
    if (await sobrio.isChecked()) await sobrio.uncheck();
    if (!(await medieval.isChecked())) await medieval.check();
    await expect(html).toHaveAttribute('data-era', 'medieval');
    expect(await moldura(page)).toContain('data:image/svg+xml');

    await cosmica.check();
    await expect(html).toHaveAttribute('data-era', 'cosmico');
    await expect(salvo).toBeVisible();

    // Sem a cópia local, a era volta do banco.
    await page.evaluate(() => window.localStorage.removeItem('unipolaris:aparencia'));
    await page.reload();
    await expect(html).toHaveAttribute('data-era', 'cosmico');

    await irPara(page, 'Sistema');
    await expect(sobrio).toBeVisible({ timeout: 30_000 });
    await sobrio.check();
    await expect(html).toHaveAttribute('data-sobrio', 'true');
    await expect(salvo).toBeVisible();
    await expect.poll(() => moldura(page)).toBe('none');
  } finally {
    // Volta ao padrão.
    if (await sobrio.isChecked()) await sobrio.uncheck();
    if (!(await medieval.isChecked())) await medieval.check();
    await expect(html).toHaveAttribute('data-era', 'medieval');
    await expect(html).not.toHaveAttribute('data-sobrio', 'true');
    await expect(salvo).toBeVisible();
  }
});

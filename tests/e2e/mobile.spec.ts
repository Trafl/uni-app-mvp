import { expect, test, type Page } from '@playwright/test';
import { chaveSessao, envLocal, sessaoLocal } from './supabaseLocal';
import { irPara } from './navegacao';

// F11.3 — layout mobile: em 375 px a navegação funciona com o dedo,
// não há rolagem horizontal e cada aba tem o botão "?" de ajuda.

const EMAIL_MESTRE = 'pivolluz@gmail.com';
const EMAIL_JOGADOR = envLocal('UNI_EMAIL');

async function entrarComo(page: Page, email: string) {
  const sessao = await sessaoLocal(email);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
}

async function semRolagemHorizontal(page: Page, aba: string) {
  const medidas = await page.evaluate(() => ({
    scroll: document.scrollingElement?.scrollWidth ?? 0,
    vista: window.innerWidth,
  }));
  // DIAGNÓSTICO TEMPORÁRIO: cadeia de pais das sub-abas com a largura de cada um.
  const cadeia = await page.evaluate(() => {
    const saida: string[] = [];
    let el: Element | null = document.getElementById('aba-versoes');
    for (let i = 0; el && i < 12; i++, el = el.parentElement) {
      const r = el.getBoundingClientRect();
      const cls = (el.getAttribute('class') ?? '').split(' ')[0];
      saida.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${cls} left=${Math.round(r.left)} w=${Math.round(r.width)} display=${getComputedStyle(el).display}`);
    }
    return saida;
  });
  console.log('[diag-cadeia]', aba, JSON.stringify(cadeia, null, 1));
  expect(
    medidas.scroll,
    `rolagem horizontal na aba ${aba}: ${medidas.scroll} > ${medidas.vista}`,
  ).toBeLessThanOrEqual(medidas.vista + 1);
}

test('mobile 375px: mestre navega pelas abas sem rolagem horizontal e com ajuda', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 375, height: 812 });
  await entrarComo(page, EMAIL_MESTRE);
  await page.goto('/');

  const abas = ['Fichas', 'Lore', 'Chat', 'Guia', 'Armazém', 'Sistema'];
  for (const nomeAba of abas) {
    await irPara(page, nomeAba);
    await page.waitForTimeout(400);
    await semRolagemHorizontal(page, nomeAba);

    // O botão "?" existe e abre o guia da aba.
    const botaoAjuda = page.getByRole('button', { name: 'Ajuda desta aba' });
    await expect(botaoAjuda).toBeVisible();
    await botaoAjuda.click();
    await expect(page.locator('.ajuda-aba')).toBeVisible();
    await botaoAjuda.click();
    await expect(page.locator('.ajuda-aba')).toHaveCount(0);
  }
});

test('mobile 375px: jogador navega e a ficha tem ajuda por seção', async ({ page }) => {
  test.setTimeout(120_000);
  test.skip(!EMAIL_JOGADOR, 'UNI_EMAIL não configurado.');
  await page.setViewportSize({ width: 375, height: 812 });
  await entrarComo(page, EMAIL_JOGADOR!);
  await page.goto('/');

  for (const nomeAba of ['Ficha', 'Itens', 'Conhecimentos', 'Chat', 'Sistema']) {
    await irPara(page, nomeAba);
    await page.waitForTimeout(400);
    await semRolagemHorizontal(page, nomeAba);
    await expect(page.getByRole('button', { name: 'Ajuda desta aba' })).toBeVisible();
  }
});

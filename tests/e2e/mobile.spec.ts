import { expect, test, type Page } from '@playwright/test';
import { chaveSessao, envLocal, sessaoLocal } from './supabaseLocal';
import { irPara } from './navegacao';

// F11.3 e UI.2 — layout mobile: em 375 e 390 px a navegação funciona com o dedo,
// não há rolagem horizontal e cada aba tem o botão "?" de ajuda.

const EMAIL_MESTRE = 'unipolaris@gmail.com';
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
  expect(
    medidas.scroll,
    `rolagem horizontal na aba ${aba}: ${medidas.scroll} > ${medidas.vista}`,
  ).toBeLessThanOrEqual(medidas.vista + 1);
}

for (const largura of [375, 390]) {
  test(`mobile ${largura}px: mestre navega pelas abas sem rolagem horizontal e com ajuda`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: largura, height: 812 });
    await entrarComo(page, EMAIL_MESTRE);
    await page.goto('/');

    // Todos os destinos do mestre (spec de interface 4.1), inclusive os do Mais.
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

  test(`mobile ${largura}px: jogador navega por todos os destinos e a ficha tem ajuda`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    test.skip(!EMAIL_JOGADOR, 'UNI_EMAIL não configurado.');
    await page.setViewportSize({ width: largura, height: 812 });
    await entrarComo(page, EMAIL_JOGADOR!);
    await page.goto('/');

    // Todos os destinos do jogador (spec de interface 4.1), inclusive os do Mais.
    const abas = ['Ficha', 'Itens', 'Conhecimentos', 'Chat', 'Relações', 'Anotações', 'Personagens', 'Biblioteca', 'Sistema'];
    for (const nomeAba of abas) {
      await irPara(page, nomeAba);
      await page.waitForTimeout(400);
      await semRolagemHorizontal(page, nomeAba);
      await expect(page.getByRole('button', { name: 'Ajuda desta aba' })).toBeVisible();
    }
  });
}

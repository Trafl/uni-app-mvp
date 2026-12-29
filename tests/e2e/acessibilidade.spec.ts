import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { chaveSessao, envLocal, sessaoLocal } from './supabaseLocal';
import { irPara } from './navegacao';

// UI.10 — auditoria de acessibilidade com axe (WCAG 2.1 A e AA) nas telas
// principais, no desktop e no celular. Falha em violação crítica ou séria;
// as moderadas e leves só aparecem no relatório do teste.

const EMAIL_MESTRE = 'unipolaris@gmail.com';
const EMAIL_JOGADOR = envLocal('UNI_EMAIL');
const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function entrarComo(page: Page, email: string) {
  const sessao = await sessaoLocal(email);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
}

type Achado = { tela: string; regra: string; impacto: string; alvos: string[] };

async function auditar(page: Page, tela: string, achados: Achado[]) {
  // Espera os carregamentos da tela terminarem antes de auditar.
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(300);
  const resultado = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze();
  for (const violacao of resultado.violations) {
    achados.push({
      tela,
      regra: violacao.id,
      impacto: violacao.impact ?? 'desconhecido',
      alvos: violacao.nodes.slice(0, 5).map((no) => no.target.join(' ')),
    });
  }
}

function graves(achados: Achado[]) {
  return achados.filter((a) => a.impacto === 'critical' || a.impacto === 'serious');
}

async function relatar(achados: Achado[]) {
  await test.info().attach('axe.json', {
    body: JSON.stringify(achados, null, 2),
    contentType: 'application/json',
  });
  expect(graves(achados), JSON.stringify(graves(achados), null, 2)).toEqual([]);
}

for (const tamanho of [
  { nome: 'desktop', width: 1280, height: 800 },
  { nome: 'celular', width: 390, height: 844 },
]) {
  test(`axe ${tamanho.nome}: login sem violação grave`, async ({ browser }) => {
    const contexto = await browser.newContext({ viewport: tamanho });
    const page = await contexto.newPage();
    await page.goto('/');
    await expect(page.getByRole('button', { name: /Google/ })).toBeVisible();
    const achados: Achado[] = [];
    await auditar(page, 'login', achados);
    await contexto.close();
    await relatar(achados);
  });

  test(`axe ${tamanho.nome}: telas do mestre sem violação grave`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize(tamanho);
    await entrarComo(page, EMAIL_MESTRE);
    await page.goto('/');
    const achados: Achado[] = [];
    for (const destino of ['Fichas', 'Lore', 'Chat', 'Guia', 'Armazém', 'Sistema']) {
      await irPara(page, destino);
      await auditar(page, `mestre/${destino}`, achados);
    }
    // Uma ficha de PC aberta (cabeçalho, sub-abas e grade).
    await irPara(page, 'Fichas');
    const primeiraFicha = page.locator('.lista-paginada__item button').first();
    await primeiraFicha.click({ timeout: 15_000 });
    await expect(page.locator('.ficha-completa')).toBeVisible({ timeout: 15_000 });
    await auditar(page, 'mestre/ficha', achados);
    await relatar(achados);
  });

  test(`axe ${tamanho.nome}: telas do jogador sem violação grave`, async ({ page }) => {
    test.setTimeout(180_000);
    test.skip(!EMAIL_JOGADOR, 'UNI_EMAIL não configurado.');
    await page.setViewportSize(tamanho);
    await entrarComo(page, EMAIL_JOGADOR!);
    await page.goto('/');
    const achados: Achado[] = [];
    for (const destino of ['Ficha', 'Itens', 'Conhecimentos', 'Chat', 'Relações', 'Anotações', 'Personagens', 'Biblioteca', 'Sistema']) {
      await irPara(page, destino);
      await auditar(page, `jogador/${destino}`, achados);
    }
    await relatar(achados);
  });
}

import { expect, test, type Page } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  envLocal,
  garantirPcAtivo,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { irPara } from './navegacao';

// Girar o aparelho ou redimensionar a janela troca o desenho do Shell (computador, tablet
// e celular). A aba aberta não pode recomeçar, nem perder o que estava sendo digitado.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');
const RASCUNHO = 'E2E rascunho que ninguém salvou';

// De um desenho a outro, inclusive o salto direto entre celular e computador.
const TROCAS = [
  [800, '.shell--tablet'],
  [390, '.shell--mobile'],
  [800, '.shell--tablet'],
  [1280, '.shell--desktop'],
  [390, '.shell--mobile'],
  [1280, '.shell--desktop'],
] as const;

test.use({ viewport: { width: 1280, height: 844 }, actionTimeout: 10_000 });
test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

async function entrar(page: Page, email: string) {
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(await sessaoLocal(email))],
  );
  await page.goto('/');
}

/** Escreve nas anotações da ficha aberta, sem salvar, e troca a largura da tela. */
async function escreverETrocarLargura(page: Page) {
  const aba = page.getByRole('tab', { name: 'Anotações' });
  await aba.click();
  const anotacoes = page.locator('.bloco-texto .campo-md');
  await anotacoes.getByRole('button', { name: 'Editar', exact: true }).click();
  const texto = anotacoes.locator('textarea');
  await texto.fill(RASCUNHO);
  for (const [width, desenho] of TROCAS) {
    await page.setViewportSize({ width, height: 844 });
    await expect(page.locator(desenho)).toBeVisible();
    await expect(aba, `sub-aba em ${width} px`).toHaveAttribute('aria-selected', 'true');
    await expect(texto, `texto em ${width} px`).toHaveValue(RASCUNHO);
    await expect(texto, `foco em ${width} px`).toBeFocused();
  }
}

test('jogador: a ficha e o texto digitado sobrevivem à troca de largura', async ({ page }) => {
  await garantirPcAtivo(JOGADOR!, 'PC de teste E2E');
  await entrar(page, JOGADOR!);
  await escreverETrocarLargura(page);
});

test('mestre: a ficha aberta e o texto digitado sobrevivem à troca de largura', async ({ page }) => {
  const id = await garantirPcAtivo(JOGADOR!, 'PC de teste E2E');
  const headers = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/personagens?id=eq.${id}&select=nome`, { headers });
  const [{ nome }] = (await resposta.json()) as { nome: string }[];

  await entrar(page, MESTRE);
  await irPara(page, 'Fichas');
  await page.locator('.ficha-item').filter({ hasText: nome }).first().click();
  await escreverETrocarLargura(page);
  await expect(page.getByRole('heading', { name: nome }).first()).toBeVisible();
});

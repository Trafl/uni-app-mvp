import { expect, test, type Page } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, sessaoLocal } from './supabaseLocal';

// UI.4: painel Caminhos na sub-aba Habilidades e limites do ajuste rápido do
// cabeçalho (Vida e PM entre 0 e o máximo; Estamina aceita negativo).

const EMAIL = envLocal('UNI_EMAIL');
const MUITO = '99999999';

async function abrirFichaJogador(page: Page) {
  const sessao = await sessaoLocal(EMAIL!);
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(sessao)],
  );
  await page.goto('/');
  await expect(page.getByLabel('Ficha', { exact: true }).first()).toBeVisible();
  const formCriacao = page.locator('#nome-personagem');
  const cabecalho = page.getByRole('group', { name: 'Escolher recurso' });
  await expect(formCriacao.or(cabecalho).first()).toBeVisible();
  if (await formCriacao.isVisible()) {
    await formCriacao.fill('PC de teste E2E');
    await page.getByRole('button', { name: 'Criar ficha' }).click();
  }
  await expect(cabecalho).toBeVisible();
}

async function ajustar(page: Page, recurso: 'Vida' | 'Estamina' | 'PM', operacao: '−' | '+', valor: string) {
  await page.getByRole('group', { name: 'Escolher recurso' }).getByRole('button', { name: recurso }).click();
  await page.getByLabel('Valor a adicionar ou subtrair').fill(valor);
  const nome = operacao === '−' ? `Subtrair ${valor} de ${recurso}` : `Adicionar ${valor} a ${recurso}`;
  await page.getByRole('button', { name: nome }).click();
  await expect(page.getByLabel('Valor a adicionar ou subtrair')).toHaveValue('');
}

function barra(page: Page, recurso: string) {
  return page.getByRole('progressbar', { name: `${recurso} atual` });
}

test('ficha: painel Caminhos em Habilidades', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !EMAIL, 'Supabase local ou UNI_EMAIL não configurado.');
  await abrirFichaJogador(page);

  await page.getByRole('tab', { name: 'Habilidades' }).click();
  await expect(page.getByLabel(/^Nível de domínio de /).first()).toBeVisible();
  await expect(page.getByLabel(/^Nível de domínio de /)).toHaveCount(12);
});

test('ficha: ajuste rápido respeita 0 e o máximo; Estamina fica negativa', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !EMAIL, 'Supabase local ou UNI_EMAIL não configurado.');
  await abrirFichaJogador(page);

  for (const recurso of ['Vida', 'PM'] as const) {
    await ajustar(page, recurso, '−', MUITO);
    await expect(barra(page, recurso)).toHaveAttribute('aria-valuenow', '0');
    await ajustar(page, recurso, '+', MUITO);
    const maximo = await barra(page, recurso).getAttribute('aria-valuemax');
    await expect(barra(page, recurso)).toHaveAttribute('aria-valuenow', maximo!);
  }

  // Estamina: desce abaixo de zero e volta ao máximo.
  await ajustar(page, 'Estamina', '+', MUITO);
  const maxEstamina = Number(await barra(page, 'Estamina').getAttribute('aria-valuemax'));
  await ajustar(page, 'Estamina', '−', String(maxEstamina + 10));
  await expect(barra(page, 'Estamina')).toHaveAttribute('aria-valuenow', '-10');
  await ajustar(page, 'Estamina', '+', MUITO);
  await expect(barra(page, 'Estamina')).toHaveAttribute('aria-valuenow', String(maxEstamina));
});

test('ficha: sub-abas trocam pelo teclado (UI.3)', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !EMAIL, 'Supabase local ou UNI_EMAIL não configurado.');
  await abrirFichaJogador(page);

  const resumo = page.getByRole('tab', { name: 'Resumo' });
  const habilidades = page.getByRole('tab', { name: 'Habilidades' });
  await resumo.click();
  await expect(resumo).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(habilidades).toBeFocused();
  await expect(habilidades).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel(/^Nível de domínio de /).first()).toBeVisible();
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Versões' })).toBeFocused();
  await page.keyboard.press('Home');
  await expect(resumo).toBeFocused();
  await expect(resumo).toHaveAttribute('aria-selected', 'true');
});

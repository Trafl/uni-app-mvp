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
  // O layout salvo (fichaLayout.spec) pode trazer os painéis recolhidos.
  await page.getByRole('button', { name: /Expandir tudo/ }).click();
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
  // O painel pode vir recolhido do layout salvo: basta estar na sub-aba.
  await expect(page.getByLabel(/^Nível de domínio de /).first()).toBeAttached();
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Versões' })).toBeFocused();
  await page.keyboard.press('Home');
  await expect(resumo).toBeFocused();
  await expect(resumo).toHaveAttribute('aria-selected', 'true');
});

test('ficha: selo de ascensão só aparece com ascensão (UI.8)', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !EMAIL, 'Supabase local ou UNI_EMAIL não configurado.');
  await abrirFichaJogador(page);

  const selo = page.locator('.cabecalho-ficha__faccao');
  const faccao = page.getByRole('combobox', { name: /^Ascensão/ });
  const salvar = page.getByRole('button', { name: 'Salvar recursos' });

  // O layout salvo pode trazer o painel Recursos recolhido (fichaLayout.spec).
  await page.getByRole('tab', { name: 'Resumo' }).click();
  const tituloRecursos = page
    .locator('[data-painel-id="recursos"]')
    .getByRole('button', { name: 'Recursos', exact: true });
  if ((await tituloRecursos.getAttribute('aria-expanded')) === 'false') await tituloRecursos.click();

  // Salvar recarrega o cabeçalho e o painel, que dividem uma leitura de
  // ficha_sistema feita depois da gravação (leiturasFicha.ts), e o painel refaz
  // o rascunho a partir do banco: espera essa leitura antes da próxima escolha,
  // para a recarga não desfazer a escolha seguinte.
  let leituras = 0;
  page.on('response', (resposta) => {
    if (resposta.url().includes('/rest/v1/ficha_sistema') && resposta.request().method() === 'GET') leituras += 1;
  });
  async function escolher(valor: '' | 'solar' | 'lunar') {
    const antes = leituras;
    await faccao.selectOption(valor);
    await salvar.click();
    await expect.poll(() => leituras).toBeGreaterThanOrEqual(antes + 1);
    await expect(faccao).toHaveValue(valor);
  }

  // Começa sem ascensão, para o teste ser reexecutável.
  await expect(faccao).toBeVisible();
  if ((await faccao.inputValue()) !== '') await escolher('');
  await expect(selo).toHaveCount(0);

  await escolher('solar');
  await expect(selo).toHaveText('Ascensão Solar');
  await expect(selo).toHaveClass(/cabecalho-ficha__faccao--solar/);

  await escolher('lunar');
  await expect(selo).toHaveText('Ascensão Lunar');
  await expect(selo).toHaveClass(/cabecalho-ficha__faccao--lunar/);

  await escolher('');
  await expect(selo).toHaveCount(0);
});

test('ficha: sub-aba Itens do jogador só mostra, com Equipamentos primeiro', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !EMAIL, 'Supabase local ou UNI_EMAIL não configurado.');
  await abrirFichaJogador(page);

  await page.getByRole('tab', { name: 'Itens', exact: true }).click();
  const paineis = page.locator('[data-painel-id]');
  await expect(paineis.first()).toHaveAttribute('data-painel-id', 'equipamentos');
  await expect(paineis.nth(1)).toHaveAttribute('data-painel-id', 'itens');
  // Criar e reivindicar ficam na aba Itens da navegação.
  await expect(page.getByRole('button', { name: 'Criar item' })).toHaveCount(0);
  await expect(page.getByLabel('ID do item para reivindicar')).toHaveCount(0);
  // Seções e Versões não aparecem no fim de outra sub-aba.
  await expect(page.locator('.editor-secoes')).toHaveCount(0);
  await expect(page.locator('.editor-versoes')).toHaveCount(0);
});

test('ficha: ícone e retrato abrem em pop-up pelo botão ao lado do nome', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !EMAIL, 'Supabase local ou UNI_EMAIL não configurado.');
  await abrirFichaJogador(page);

  // O seletor não fica mais no meio da ficha.
  await expect(page.locator('.imagens-ficha')).toHaveCount(0);
  await page.getByRole('button', { name: 'Trocar ícone e retrato' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Imagens da ficha' });
  await expect(dialogo).toBeVisible();
  await expect(dialogo.getByText('Ícone', { exact: true })).toBeVisible();
  await expect(dialogo.getByText('Retrato', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
});

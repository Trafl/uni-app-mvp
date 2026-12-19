import { expect, test, type Page } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, sessaoLocal } from './supabaseLocal';

// UI.5: cadeado do layout e arrasto dos painéis da Ficha pela alça (mouse e
// teclado). Layout em memória: volta ao padrão e trava ao recarregar; trava
// sozinho após 5 minutos sem interação.

const EMAIL = envLocal('UNI_EMAIL');

async function abrirFichaJogador(page: Page) {
  const sessao = await sessaoLocal(EMAIL!);
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(sessao)],
  );
  await page.goto('/');
  await expect(page.getByLabel('Ficha', { exact: true }).first()).toBeVisible();
  const formCriacao = page.locator('#nome-personagem');
  const cadeado = page.getByRole('button', { name: /^Layout (travado|liberado)$/ });
  await expect(formCriacao.or(cadeado).first()).toBeVisible();
  if (await formCriacao.isVisible()) {
    await formCriacao.fill('PC de teste E2E');
    await page.getByRole('button', { name: 'Criar ficha' }).click();
  }
  await expect(cadeado).toBeVisible();
}

function ordem(page: Page) {
  return page.locator('.grade-painel [data-painel-id]').evaluateAll((els) =>
    els.map((el) => el.getAttribute('data-painel-id')),
  );
}

const PADRAO_RESUMO = ['recursos', 'atributos', 'passivos', 'bonus', 'energia'];

async function liberar(page: Page) {
  await page.getByRole('button', { name: 'Layout travado' }).click();
  await expect(page.getByRole('button', { name: 'Layout liberado' })).toHaveAttribute('aria-pressed', 'true');
}

test.beforeEach(async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !EMAIL, 'Supabase local ou UNI_EMAIL não configurado.');
  await page.setViewportSize({ width: 1280, height: 900 });
});

test('layout: travado por padrão; liberado mostra alças, dica e barra', async ({ page }) => {
  await abrirFichaJogador(page);
  await expect.poll(() => ordem(page)).toEqual(PADRAO_RESUMO);
  await expect(page.getByRole('button', { name: /^Mover painel / })).toHaveCount(0);

  await liberar(page);
  await expect(page.getByRole('button', { name: /^Mover painel / })).toHaveCount(5);
  await expect(page.getByRole('note').filter({ hasText: 'Layout liberado' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Restaurar padrão' })).toBeVisible();

  // A alça tem área de toque de 44 px.
  const caixa = await page.getByRole('button', { name: 'Mover painel Recursos' }).boundingBox();
  expect(caixa!.width).toBeGreaterThanOrEqual(44);
  expect(caixa!.height).toBeGreaterThanOrEqual(44);

  // Concluir trava; a dica não se repete.
  await page.getByRole('button', { name: 'Concluir' }).click();
  await expect(page.getByRole('button', { name: 'Layout travado' })).toBeVisible();
  await liberar(page);
  await expect(page.getByRole('note').filter({ hasText: 'Layout liberado' })).toHaveCount(0);
});

test('layout: arrasta com o mouse pela alça e mantém até recarregar', async ({ page }) => {
  await abrirFichaJogador(page);
  await liberar(page);
  // Painéis recolhidos cabem na tela: origem e destino ficam visíveis.
  await page.getByRole('button', { name: /Recolher tudo/ }).click();
  await page.getByRole('button', { name: 'Mover painel Recursos' }).scrollIntoViewIfNeeded();

  const alca = page.getByRole('button', { name: 'Mover painel Energia' });
  const alvo = page.locator('[data-painel-id="recursos"]');
  const de = (await alca.boundingBox())!;
  const para = (await alvo.boundingBox())!;
  await page.mouse.move(de.x + de.width / 2, de.y + de.height / 2);
  await page.mouse.down();
  await page.mouse.move(de.x + de.width / 2, de.y + de.height / 2 - 10, { steps: 3 });
  await page.mouse.move(para.x + 30, para.y + 20, { steps: 15 });
  await page.mouse.move(para.x + 20, para.y + 15, { steps: 3 });
  await page.mouse.up();

  await expect.poll(() => ordem(page)).toEqual(['energia', 'recursos', 'atributos', 'passivos', 'bonus']);

  // Concluir mantém o layout em memória.
  await page.getByRole('button', { name: 'Concluir' }).click();
  await expect.poll(() => ordem(page)).toEqual(['energia', 'recursos', 'atributos', 'passivos', 'bonus']);

  // Recarregar: layout volta ao padrão (sem banco na UI.5) e o cadeado trava.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Layout travado' })).toBeVisible();
  await expect.poll(() => ordem(page)).toEqual(PADRAO_RESUMO);
});

test('layout: teclado move com Espaço e setas; Esc cancela', async ({ page }) => {
  await abrirFichaJogador(page);
  await liberar(page);

  // Cada passo espera o anúncio do leitor de tela (o @dnd-kit reage no quadro seguinte).
  const anuncio = (texto: string) => expect(page.getByRole('status').filter({ hasText: texto })).toHaveCount(1);
  const alcaRecursos = page.getByRole('button', { name: 'Mover painel Recursos' });

  // Esc cancela: a ordem não muda.
  await alcaRecursos.focus();
  await page.keyboard.press('Space');
  await anuncio('Painel Recursos sobre Recursos.');
  await page.keyboard.press('ArrowDown');
  await anuncio('Painel Recursos sobre Atributos.');
  await page.keyboard.press('Escape');
  await anuncio('Movimento do painel Recursos cancelado.');
  await expect.poll(() => ordem(page)).toEqual(PADRAO_RESUMO);

  // Espaço pega, seta para baixo leva até Atributos, Espaço solta.
  await alcaRecursos.focus();
  await page.keyboard.press('Space');
  await anuncio('Painel Recursos sobre Recursos.');
  await page.keyboard.press('ArrowDown');
  await anuncio('Painel Recursos sobre Atributos.');
  await page.keyboard.press('Space');
  await anuncio('Painel Recursos solto no lugar de Atributos.');
  await expect.poll(() => ordem(page)).toEqual(['atributos', 'recursos', 'passivos', 'bonus', 'energia']);

  // Restaurar padrão volta à ordem do registro.
  await page.getByRole('button', { name: 'Restaurar padrão' }).click();
  await expect.poll(() => ordem(page)).toEqual(PADRAO_RESUMO);
});

test('layout: subir e descer no celular', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirFichaJogador(page);
  await liberar(page);

  await page.getByRole('button', { name: 'Descer painel Recursos' }).click();
  await expect.poll(() => ordem(page)).toEqual(['atributos', 'recursos', 'passivos', 'bonus', 'energia']);
  await page.getByRole('button', { name: 'Subir painel Energia' }).click();
  await expect.poll(() => ordem(page)).toEqual(['atributos', 'recursos', 'passivos', 'energia', 'bonus']);
  await expect(page.getByRole('button', { name: 'Subir painel Atributos' })).toBeDisabled();

  // Sem rolagem horizontal em 390 px com o layout liberado.
  const largura = await page.evaluate(() => document.scrollingElement?.scrollWidth ?? 0);
  expect(largura).toBeLessThanOrEqual(391);
});

test('layout: trava sozinho após 5 minutos sem interação', async ({ page }) => {
  await page.clock.install();
  await abrirFichaJogador(page);
  await liberar(page);

  await page.clock.fastForward('04:50');
  await expect(page.getByRole('button', { name: 'Layout liberado' })).toBeVisible();
  await page.clock.fastForward('00:15');
  await expect(page.getByRole('button', { name: 'Layout travado' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Mover painel / })).toHaveCount(0);
});

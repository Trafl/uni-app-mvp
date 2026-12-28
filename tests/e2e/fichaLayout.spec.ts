import { expect, test, type Page } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, headersRest, sessaoLocal } from './supabaseLocal';

// UI.5: cadeado do layout e arrasto dos painéis da Ficha pela alça (mouse e
// teclado); trava ao recarregar e após 5 minutos sem interação.
// UI.6: o layout é gravado em preferencias_layout ao travar e vale em todos
// os aparelhos do usuário.

const EMAIL = envLocal('UNI_EMAIL');

// Começa e termina cada teste sem layout gravado (o PC de teste é compartilhado).
async function apagarLayoutsGravados() {
  const token = String((await sessaoLocal(EMAIL!)).access_token);
  const resposta = await fetch(
    `${SUPABASE_URL}/rest/v1/preferencias_layout?usuario_email=eq.${encodeURIComponent(EMAIL!)}`,
    { method: 'DELETE', headers: headersRest(token) },
  );
  if (!resposta.ok) throw new Error(`Não foi possível limpar o layout (${resposta.status}).`);
}

async function layoutsGravados(): Promise<{ aba: string; layout: { id: string }[] }[]> {
  const token = String((await sessaoLocal(EMAIL!)).access_token);
  const resposta = await fetch(
    `${SUPABASE_URL}/rest/v1/preferencias_layout?usuario_email=eq.${encodeURIComponent(EMAIL!)}&select=aba,layout`,
    { headers: headersRest(token) },
  );
  return resposta.json();
}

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

const PADRAO_RESUMO = ['recursos', 'passivos', 'bonus', 'atributos', 'energia'];

async function liberar(page: Page) {
  await page.getByRole('button', { name: 'Layout travado' }).click();
  await expect(page.getByRole('button', { name: 'Layout liberado' })).toHaveAttribute('aria-pressed', 'true');
}

test.beforeEach(async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !EMAIL, 'Supabase local ou UNI_EMAIL não configurado.');
  await apagarLayoutsGravados();
  await page.setViewportSize({ width: 1280, height: 900 });
});

test.afterEach(async () => {
  if (SUPABASE_URL && CHAVE_PUBLICA && EMAIL) await apagarLayoutsGravados();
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

test('layout: arrasta com o mouse pela alça e mantém ao recarregar', async ({ page }) => {
  await abrirFichaJogador(page);
  await liberar(page);
  // Painéis recolhidos cabem na tela: origem e destino ficam visíveis.
  await page.getByRole('button', { name: /Recolher tudo/ }).click();
  await page.locator('[data-painel-id="bonus"]').evaluate((el) => el.scrollIntoView({ block: 'center' }));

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

  await expect.poll(() => ordem(page)).toEqual(['energia', 'recursos', 'passivos', 'bonus', 'atributos']);

  // Concluir trava e grava o layout no banco.
  await page.getByRole('button', { name: 'Concluir' }).click();
  await expect.poll(() => ordem(page)).toEqual(['energia', 'recursos', 'passivos', 'bonus', 'atributos']);
  await expect
    .poll(async () => (await layoutsGravados()).find((l) => l.aba === 'resumo')?.layout.map((p) => p.id))
    .toEqual(['energia', 'recursos', 'passivos', 'bonus', 'atributos']);

  // Recarregar: o cadeado volta a travar e o layout continua.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Layout travado' })).toBeVisible();
  await expect.poll(() => ordem(page)).toEqual(['energia', 'recursos', 'passivos', 'bonus', 'atributos']);
});

test('layout: persiste entre aparelhos; restaurar padrão apaga a linha', async ({ browser, page }) => {
  // Aparelho 1 (celular): desce Recursos e conclui.
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirFichaJogador(page);
  await liberar(page);
  await page.getByRole('button', { name: 'Descer painel Recursos' }).click();
  await page.getByRole('button', { name: 'Concluir' }).click();
  const movido = ['passivos', 'recursos', 'bonus', 'atributos', 'energia'];
  await expect.poll(async () => (await layoutsGravados()).length).toBe(1);

  // Aparelho 2 (outro navegador, sem cache): abre com o mesmo layout.
  const outro = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const desktop = await outro.newPage();
  await abrirFichaJogador(desktop);
  await expect.poll(() => ordem(desktop)).toEqual(movido);

  // Aparelho 2 restaura o padrão: a linha some do banco.
  await liberar(desktop);
  await desktop.getByRole('button', { name: 'Restaurar padrão' }).click();
  await desktop.getByRole('button', { name: 'Concluir' }).click();
  await expect.poll(async () => (await layoutsGravados()).length).toBe(0);
  await outro.close();

  // Aparelho 1, ao reabrir, volta ao padrão.
  await page.reload();
  await expect.poll(() => ordem(page)).toEqual(PADRAO_RESUMO);
});

test('layout: falha ao gravar mostra aviso e "Tentar de novo" envia', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirFichaJogador(page);
  await page.route('**/rest/v1/preferencias_layout**', (rota) =>
    rota.request().method() === 'GET' ? rota.continue() : rota.abort(),
  );
  await liberar(page);
  await page.getByRole('button', { name: 'Descer painel Recursos' }).click();
  await page.getByRole('button', { name: 'Concluir' }).click();

  const aviso = page.getByRole('alert').filter({ hasText: 'Layout não salvo.' });
  await expect(aviso).toBeVisible();
  // O layout continua na tela.
  await expect.poll(() => ordem(page)).toEqual(['passivos', 'recursos', 'bonus', 'atributos', 'energia']);
  expect(await layoutsGravados()).toEqual([]);

  await page.unroute('**/rest/v1/preferencias_layout**');
  await aviso.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(aviso).toHaveCount(0);
  await expect.poll(async () => (await layoutsGravados()).length).toBe(1);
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
  await anuncio('Painel Recursos sobre Bônus manuais.');
  await page.keyboard.press('Escape');
  await anuncio('Movimento do painel Recursos cancelado.');
  await expect.poll(() => ordem(page)).toEqual(PADRAO_RESUMO);

  // Espera os painéis voltarem ao lugar: pegar no meio da volta mede a posição errada.
  await expect
    .poll(() =>
      page.locator('[data-painel-id]').evaluateAll((els) =>
        els.every((el) => getComputedStyle(el).transform === 'none' && el.getAnimations().length === 0),
      ),
    )
    .toBe(true);

  // Espaço pega, seta para baixo leva até Bônus manuais, Espaço solta.
  await alcaRecursos.focus();
  await page.keyboard.press('Space');
  await anuncio('Painel Recursos sobre Recursos.');
  await page.keyboard.press('ArrowDown');
  await anuncio('Painel Recursos sobre Bônus manuais.');
  await page.keyboard.press('Space');
  await anuncio('Painel Recursos solto no lugar de Bônus manuais.');
  await expect.poll(() => ordem(page)).toEqual(['passivos', 'bonus', 'recursos', 'atributos', 'energia']);

  // Restaurar padrão volta à ordem do registro.
  await page.getByRole('button', { name: 'Restaurar padrão' }).click();
  await expect.poll(() => ordem(page)).toEqual(PADRAO_RESUMO);
});

test('layout: subir e descer no celular', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirFichaJogador(page);
  await liberar(page);

  await page.getByRole('button', { name: 'Descer painel Recursos' }).click();
  await expect.poll(() => ordem(page)).toEqual(['passivos', 'recursos', 'bonus', 'atributos', 'energia']);
  await page.getByRole('button', { name: 'Subir painel Energia' }).click();
  await expect.poll(() => ordem(page)).toEqual(['passivos', 'recursos', 'bonus', 'energia', 'atributos']);
  await expect(page.getByRole('button', { name: 'Subir painel Passivos' })).toBeDisabled();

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

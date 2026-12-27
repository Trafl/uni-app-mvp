import { expect, test, type Page } from '@playwright/test';
import {
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
  SUPABASE_URL,
} from './supabaseLocal';
import { escolherPersonagem } from './navegacao';

// F6.3 — liberação de lore por ficha: "Liberar tudo" (recursivo),
// "Selecionar" (só os marcados, sem filhos) e revogação. A verificação
// final é feita como o jogador, via RLS de nos_lore.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');

test.skip(!SUPABASE_URL || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

test('liberar tudo: pasta recursiva aparece para o jogador, inclusive conteúdo futuro', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const nomePasta = `LoreLib ${sufixo}`;
  const nomeDoc = `DocLib ${sufixo}`;

  const pc = await pcDoJogador();
  await entrar(page, MESTRE);

  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Lore' }).click();
    await expect(page.getByRole('heading', { name: 'Lore' })).toBeVisible({ timeout: 30_000 });

    await criarPasta(page, nomePasta);
    await linhaCom(page, nomePasta).getByRole('button', { name: /^Ações de / }).click();
    await page.getByRole('menuitem', { name: 'Novo documento aqui', exact: true }).click();
    await page.getByLabel('Título do documento').fill(nomeDoc);
    await formAberto(page).getByRole('button', { name: 'Criar' }).click();
    await expect(linhaCom(page, nomeDoc)).toBeVisible({ timeout: 15_000 });

    // Libera a pasta inteira (recursivo) para o PC do jogador.
    await linhaCom(page, nomePasta).getByRole('button', { name: /^Ações de / }).click();
    await page.getByRole('menuitem', { name: 'Liberar', exact: true }).click();
    await escolherPersonagem(page.getByLabel('Ficha de PC'), pc.nome);
    await expect(page.getByText(/Liberar tudo/)).toBeVisible();
    await formAberto(page).getByRole('button', { name: 'Liberar', exact: true }).click();
    await expect(linhaCom(page, nomePasta).locator('.lore-no__liberado')).toHaveText(
      '1 ficha(s)',
      { timeout: 15_000 },
    );

    // O jogador vê a pasta e o documento (recursivo cobre os dois).
    const ids = await idsPorTitulo([nomePasta, nomeDoc]);
    const visiveis = await nosVisiveisParaJogador(ids);
    expect(visiveis.sort()).toEqual(ids.sort());
  } finally {
    await limparLoreTeste([nomePasta, nomeDoc]);
  }
});

test('selecionar e revogar: só o marcado aparece; revogar esconde', async ({ page }) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const nomePasta = `LoreSel ${sufixo}`;
  const nomeDocA = `DocSelA ${sufixo}`;
  const nomeDocB = `DocSelB ${sufixo}`;

  const pc = await pcDoJogador();
  await entrar(page, MESTRE);

  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Lore' }).click();
    await expect(page.getByRole('heading', { name: 'Lore' })).toBeVisible({ timeout: 30_000 });

    await criarPasta(page, nomePasta);
    for (const nomeDoc of [nomeDocA, nomeDocB]) {
      await linhaCom(page, nomePasta).getByRole('button', { name: /^Ações de / }).click();
      await page.getByRole('menuitem', { name: 'Novo documento aqui', exact: true }).click();
      await page.getByLabel('Título do documento').fill(nomeDoc);
      await formAberto(page).getByRole('button', { name: 'Criar' }).click();
      await expect(linhaCom(page, nomeDoc)).toBeVisible({ timeout: 15_000 });
    }

    // Selecionar: marca só o DocSelA — a pasta e o DocSelB ficam ocultos.
    await linhaCom(page, nomePasta).getByRole('button', { name: /^Ações de / }).click();
    await page.getByRole('menuitem', { name: 'Liberar', exact: true }).click();
    await escolherPersonagem(page.getByLabel('Ficha de PC'), pc.nome);
    await page.locator('.lore-form label', { hasText: 'Selecionar' }).click();
    await page
      .locator('.lore-check label', { hasText: nomeDocA })
      .locator('input[type="checkbox"]')
      .check();
    await formAberto(page).getByRole('button', { name: 'Liberar', exact: true }).click();
    await expect(linhaCom(page, nomeDocA).locator('.lore-no__liberado')).toHaveText(
      '1 ficha(s)',
      { timeout: 15_000 },
    );

    const ids = await idsPorTitulo([nomePasta, nomeDocA, nomeDocB]);
    const visiveis = await nosVisiveisParaJogador(ids);
    // Só o documento marcado é visível para o jogador.
    const tituloPorId = await titulosPorId(ids);
    expect(visiveis.map((id) => tituloPorId[id]).sort()).toEqual([nomeDocA]);

    // Revogar a liberação do documento: o selo some após recarregar.
    await linhaCom(page, nomeDocA).getByRole('button', { name: /^Ações de / }).click();
    await page.getByRole('menuitem', { name: 'Liberar', exact: true }).click();
    await formAberto(page).getByRole('button', { name: 'Revogar' }).click();
    await expect(linhaCom(page, nomeDocA).locator('.lore-no__liberado')).toHaveCount(0, {
      timeout: 15_000,
    });
    expect(await nosVisiveisParaJogador(ids)).toEqual([]);
  } finally {
    await limparLoreTeste([nomePasta, nomeDocA, nomeDocB]);
  }
});

// ---------- helpers ----------

async function entrar(page: Page, email: string) {
  const sessao = await sessaoLocal(email);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
}

function linhaCom(page: Page, titulo: string) {
  const re = new RegExp(`^${titulo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`);
  return page.locator('.lore-no__linha', {
    has: page.locator('.lore-no__titulo', { hasText: re }),
  });
}

function formAberto(page: Page) {
  return page.locator('form.lore-form, .lore-form').last();
}

async function criarPasta(page: Page, nome: string) {
  await page.getByRole('button', { name: 'Nova pasta' }).click();
  await page.getByLabel('Nome da pasta').fill(nome);
  await formAberto(page).getByRole('button', { name: 'Criar' }).click();
  await expect(linhaCom(page, nome)).toBeVisible({ timeout: 15_000 });
}

async function headersDe(email: string) {
  const sessao = await sessaoLocal(email);
  return headersRest(String(sessao.access_token));
}

async function pcDoJogador() {
  const headers = await headersDe(MESTRE);
  const resposta = await fetch(
    `${SUPABASE_URL}/rest/v1/personagens?tipo=eq.PC&ativo=eq.true&dono_email=eq.${encodeURIComponent(JOGADOR!)}&select=id,nome&limit=1`,
    { headers },
  );
  const [pc] = (await resposta.json()) as { id: string; nome: string }[];
  if (!pc) throw new Error(`Jogador ${JOGADOR} não tem PC para receber liberação.`);
  return pc;
}

async function idsPorTitulo(titulos: string[]) {
  const headers = await headersDe(MESTRE);
  const ids: string[] = [];
  for (const titulo of titulos) {
    const resposta = await fetch(
      `${SUPABASE_URL}/rest/v1/nos_lore?titulo=eq.${encodeURIComponent(titulo)}&select=id`,
      { headers },
    );
    const [no] = (await resposta.json()) as { id: string }[];
    if (!no) throw new Error(`Nó "${titulo}" não encontrado.`);
    ids.push(no.id);
  }
  return ids;
}

async function titulosPorId(ids: string[]) {
  const headers = await headersDe(MESTRE);
  const mapa: Record<string, string> = {};
  for (const id of ids) {
    const resposta = await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?id=eq.${id}&select=titulo`, {
      headers,
    });
    const [no] = (await resposta.json()) as { titulo: string }[];
    mapa[id] = no.titulo;
  }
  return mapa;
}

// Quais dos ids o jogador consegue ler (RLS de nos_lore).
async function nosVisiveisParaJogador(ids: string[]) {
  if (ids.length === 0) return [];
  const headers = await headersDe(JOGADOR!);
  const resposta = await fetch(
    `${SUPABASE_URL}/rest/v1/nos_lore?id=in.(${ids.join(',')})&select=id`,
    { headers },
  );
  return ((await resposta.json()) as { id: string }[]).map((n) => n.id);
}

async function limparLoreTeste(titulos: string[]) {
  const headers = await headersDe(MESTRE);
  const ids = await idsPorTitulo(titulos).catch(() => [] as string[]);
  for (const id of ids) {
    await fetch(`${SUPABASE_URL}/rest/v1/liberacoes_lore?no_id=eq.${id}`, {
      method: 'DELETE',
      headers,
    });
    await fetch(`${SUPABASE_URL}/rest/v1/links?origem_tipo=eq.no&origem_id=eq.${id}`, {
      method: 'DELETE',
      headers,
    });
    await fetch(
      `${SUPABASE_URL}/rest/v1/midia_referencias?origem_tipo=eq.no_lore&origem_id=eq.${id}`,
      { method: 'DELETE', headers },
    );
  }
  // Documentos primeiro, pastas depois (FK pai_id).
  const docs = ids.filter((_, i) => titulos[i].startsWith('Doc'));
  const pastas = ids.filter((_, i) => !titulos[i].startsWith('Doc'));
  for (const id of [...docs, ...pastas]) {
    await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?id=eq.${id}`, { method: 'DELETE', headers });
  }
}

import { expect, test, type Page } from '@playwright/test';
import {
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
  SUPABASE_URL,
} from './supabaseLocal';
import { irPara } from './navegacao';

// F6.5 — exibição dos links internos: nome atual do destino quando visível,
// "conteúdo não liberado" sem vazar o título, "conteúdo removido", e as
// listas "Referenciado por" (fim do documento) e "Citado em" (ficha de PC).

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');

test.skip(!SUPABASE_URL || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

test('link visível mostra o nome; oculto e removido mostram o aviso', async ({ page }) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const nomePasta = `LinkEx ${sufixo}`;
  const nomeDocOk = `DocOk ${sufixo}`;
  const nomeSegredo = `SegredoLink ${sufixo}`;

  const pc = await pcDoJogador();
  const { pastaId, docOkId, docSegredoId } = await criarNosDaLore(
    nomePasta,
    nomeDocOk,
    nomeSegredo,
  );
  await liberarNo(docOkId, pc.id);

  // O jogador escreve um conhecimento com três links internos.
  const conhecimentoId = await inserirConhecimento(
    pc.id,
    `Links ${sufixo}`,
    `[DocOk](lore:${docOkId}) [Segredo](lore:${docSegredoId}) [Sumido](lore:00000000-0000-4000-8000-000000000000)`,
  );

  await entrarComoJogador(page);
  try {
    await page.goto('/');
    await irPara(page, 'Ficha');
    await irPara(page, 'Conhecimentos');
    await expect(page.getByText(`Links ${sufixo}`)).toBeVisible({ timeout: 30_000 });

    // Destino visível: nome atual do documento, com etiqueta Lore.
    await expect(page.locator('.link-interno--lore', { hasText: nomeDocOk })).toBeVisible();
    // Oculto: aviso sem o título do segredo em lugar nenhum.
    await expect(page.getByText('conteúdo não liberado').first()).toBeVisible();
    await expect(page.getByText(nomeSegredo)).toHaveCount(0);
    // Removido: aviso de conteúdo removido.
    await expect(page.getByText('conteúdo removido').first()).toBeVisible();
  } finally {
    await limparFixtures([docOkId, docSegredoId, pastaId], conhecimentoId);
  }
});

test('"Citado em" na ficha do PC e "Referenciado por" no documento', async ({ page }) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const nomePasta = `CitaEm ${sufixo}`;
  const nomeDocA = `DocCitaA ${sufixo}`;
  const nomeDocB = `DocCitaB ${sufixo}`;

  const pc = await pcDoJogador();
  const { docAId, docBId } = await criarDoisDocs(nomePasta, nomeDocA, nomeDocB);
  // DocA precisa ser visível para o jogador: o RLS de `links` esconde
  // referências originadas em conteúdo que ele não pode ler.
  await liberarNo(docAId, pc.id);
  await liberarNo(docBId, pc.id);

  // O mestre linka DocA -> PC do jogador e DocA -> DocB (linhas em `links`).
  await inserirLink('no', docAId, 'personagem', pc.id);
  await inserirLink('no', docAId, 'no', docBId);

  // Jogador: a ficha do próprio PC mostra "Citado em" com o título do DocA.
  await entrarComoJogador(page);
  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Ficha', exact: true }).click();
    // "Citado em" fica na sub-aba Anotações.
    await page.getByRole('tab', { name: 'Anotações' }).click({ timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Citado em' })).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.citado-em')).toContainText(nomeDocA);
  } finally {
    // O mestre confere "Referenciado por" no fim do documento citado.
    await entrar(page, MESTRE);
    await page.goto('/');
    await page.getByRole('button', { name: 'Lore' }).click();
    await expect(page.getByRole('heading', { name: 'Lore' })).toBeVisible({ timeout: 30_000 });
    const re = new RegExp(`^${nomeDocB.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`);
    await page
      .locator('.lore-no__linha', { has: page.locator('.lore-no__titulo', { hasText: re }) })
      .locator('.lore-no__titulo')
      .click();
    await expect(page.locator('.referenciado-por')).toContainText(nomeDocA, {
      timeout: 15_000,
    });
    await limparFixturesDocCita(docAId, docBId);
  }
});

// ---------- helpers ----------

async function headersDe(email: string) {
  const sessao = await sessaoLocal(email);
  return headersRest(String(sessao.access_token));
}

async function rest<T>(caminho: string, email: string, init?: RequestInit): Promise<T> {
  const headers = await headersDe(email);
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    ...init,
    headers: { ...headers, 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!resposta.ok) throw new Error(`${caminho}: ${resposta.status} ${await resposta.text()}`);
  const texto = await resposta.text();
  return (texto ? JSON.parse(texto) : null) as T;
}

async function entrar(page: Page, email: string) {
  const sessao = await sessaoLocal(email);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
}

async function entrarComoJogador(page: Page) {
  await entrar(page, JOGADOR!);
}

async function pcDoJogador() {
  const [pc] = await rest<{ id: string; nome: string }[]>(
    `personagens?tipo=eq.PC&ativo=eq.true&dono_email=eq.${encodeURIComponent(JOGADOR!)}&select=id,nome&limit=1`,
    MESTRE,
  );
  if (!pc) throw new Error(`Jogador ${JOGADOR} não tem PC.`);
  return pc;
}

async function criarNosDaLore(pasta: string, docOk: string, docSegredo: string) {
  const [p] = await rest<{ id: string }[]>(
    'nos_lore',
    MESTRE,
    {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ tipo: 'pasta', titulo: pasta }),
    },
  );
  const docs = await rest<{ id: string }[]>(
    'nos_lore',
    MESTRE,
    {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify([
        { tipo: 'documento', titulo: docOk, pai_id: p.id },
        { tipo: 'documento', titulo: docSegredo, pai_id: p.id },
      ]),
    },
  );
  const [ok, segredo] = docs;
  return { pastaId: p.id, docOkId: ok.id, docSegredoId: segredo.id };
}

async function criarDoisDocs(pasta: string, docA: string, docB: string) {
  const r = await criarNosDaLore(pasta, docA, docB);
  return { docAId: r.docOkId, docBId: r.docSegredoId };
}

async function liberarNo(noId: string, personagemId: string) {
  await rest('liberacoes_lore', MESTRE, {
    method: 'POST',
    body: JSON.stringify({ no_id: noId, personagem_id: personagemId, modo: 'so_no' }),
  });
}

async function inserirConhecimento(
  personagemId: string,
  titulo: string,
  conteudo: string,
): Promise<string> {
  const [criado] = await rest<{ id: string }[]>('conhecimentos', JOGADOR!, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ personagem_id: personagemId, titulo, conteudo_md: conteudo }),
  });
  return criado.id;
}

async function inserirLink(
  origemTipo: string,
  origemId: string,
  destinoTipo: string,
  destinoId: string,
) {
  await rest('links', MESTRE, {
    method: 'POST',
    body: JSON.stringify({
      origem_tipo: origemTipo,
      origem_id: origemId,
      destino_tipo: destinoTipo,
      destino_id: destinoId,
    }),
  });
}

async function limparFixtures(ids: string[], conhecimentoId?: string) {
  const headers = await headersDe(MESTRE);
  for (const id of ids) {
    await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?id=eq.${id}`, {
      method: 'DELETE',
      headers: { ...headers, Prefer: 'return=minimal' },
    }).catch(() => undefined);
  }
  if (conhecimentoId) {
    await fetch(`${SUPABASE_URL}/rest/v1/conhecimentos?id=eq.${conhecimentoId}`, {
      method: 'DELETE',
      headers: { ...headers, Prefer: 'return=minimal' },
    }).catch(() => undefined);
  }
}

async function limparFixturesDocCita(docAId: string, docBId: string) {
  const headers = await headersDe(MESTRE);
  await fetch(`${SUPABASE_URL}/rest/v1/links?origem_id=eq.${docAId}`, {
    method: 'DELETE',
    headers: { ...headers, Prefer: 'return=minimal' },
  }).catch(() => undefined);
  await limparFixtures([docAId, docBId]);
}

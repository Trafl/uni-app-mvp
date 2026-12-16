import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';

// F10 — backup em ZIP: o JSON dentro segue o escopo do RLS. O jogador
// exporta o que foi liberado para ele e não vê o segredo da lore; o
// mestre exporta tudo.

const MESTRE = 'pivolluz@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');

test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

test('backup: jogador exporta o liberado sem o segredo; mestre exporta tudo', async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const sufixo = Date.now().toString(36);
  const nomeSegredo = `SegredoBackup ${sufixo}`;
  const nomeLiberado = `LiberadoBackup ${sufixo}`;
  const headersMestre = await headersDe(MESTRE);
  const pcId = await pcAtivoDoJogador();

  // Pasta liberada com um documento; outra pasta fica secreta.
  const [pastaLivre] = await rest<{ id: string }[]>('nos_lore', headersMestre, {
    method: 'POST',
    body: JSON.stringify({ tipo: 'pasta', titulo: `MundoLivre ${sufixo}` }),
  });
  const [pastaSecreta] = await rest<{ id: string }[]>('nos_lore', headersMestre, {
    method: 'POST',
    body: JSON.stringify({ tipo: 'pasta', titulo: `MundoSecreto ${sufixo}` }),
  });
  const [docLiberado] = await rest<{ id: string }[]>('nos_lore', headersMestre, {
    method: 'POST',
    body: JSON.stringify({
      tipo: 'documento',
      titulo: nomeLiberado,
      pai_id: pastaLivre.id,
      conteudo_md: 'Conteúdo liberado do backup',
    }),
  });
  const [docSegredo] = await rest<{ id: string }[]>('nos_lore', headersMestre, {
    method: 'POST',
    body: JSON.stringify({
      tipo: 'documento',
      titulo: nomeSegredo,
      pai_id: pastaSecreta.id,
      conteudo_md: 'Conteúdo secreto do backup',
    }),
  });
  await rest('liberacoes_lore', headersMestre, {
    method: 'POST',
    body: JSON.stringify({
      no_id: pastaLivre.id,
      personagem_id: pcId,
      modo: 'recursivo',
    }),
  });

  const contextoJogador = await browser.newContext();
  const paginaJogador = await contextoJogador.newPage();
  const paginaMestre = await browser.newPage();

  try {
    // Jogador baixa o backup na aba Sistema.
    await entrarComo(paginaJogador, JOGADOR!);
    await paginaJogador.goto('/');
    await paginaJogador.getByRole('button', { name: 'Sistema' }).click();
    const [downloadJogador] = await Promise.all([
      paginaJogador.waitForEvent('download', { timeout: 120_000 }),
      paginaJogador.getByRole('button', { name: 'Baixar backup (.zip)' }).click(),
    ]);
    const zipJogador = unzipSync(
      readFileSync(await downloadJogador.path()),
    );
    const dadosJogador = JSON.parse(
      strFromU8(zipJogador['dados.json']),
    ) as { dados: Record<string, { titulo?: string; conteudo_md?: string }[]> };

    const titulosJogador = (dadosJogador.dados['nos_lore'] ?? []).map(
      (no) => no.titulo,
    );
    expect(titulosJogador).toContain(nomeLiberado);
    expect(titulosJogador).not.toContain(nomeSegredo);
    // O .md do documento liberado vai junto, com o conteúdo.
    const mdLiberado = Object.keys(zipJogador).find(
      (caminho) =>
        caminho.startsWith('documentos/') && caminho.includes('LiberadoBackup'),
    );
    expect(mdLiberado).toBeTruthy();
    expect(strFromU8(zipJogador[mdLiberado!])).toContain(
      'Conteúdo liberado do backup',
    );
    // Estrutura mínima do JSON.
    for (const tabela of ['personagens', 'itens', 'midias', 'fichas_versoes']) {
      expect(dadosJogador.dados[tabela]).toBeDefined();
    }

    // Mestre baixa o backup: os dois documentos aparecem.
    await entrarComo(paginaMestre, MESTRE);
    await paginaMestre.goto('/');
    await paginaMestre.getByRole('button', { name: 'Sistema' }).click();
    const [downloadMestre] = await Promise.all([
      paginaMestre.waitForEvent('download', { timeout: 120_000 }),
      paginaMestre.getByRole('button', { name: 'Baixar backup (.zip)' }).click(),
    ]);
    const zipMestre = unzipSync(readFileSync(await downloadMestre.path()));
    const dadosMestre = JSON.parse(strFromU8(zipMestre['dados.json'])) as {
      dados: Record<string, { titulo?: string }[]>;
    };
    const titulosMestre = (dadosMestre.dados['nos_lore'] ?? []).map(
      (no) => no.titulo,
    );
    expect(titulosMestre).toContain(nomeLiberado);
    expect(titulosMestre).toContain(nomeSegredo);
  } finally {
    await contextoJogador.close();
    await rest(
      `liberacoes_lore?personagem_id=eq.${pcId}&no_id=in.(${pastaLivre.id},${docLiberado.id})`,
      headersMestre,
      { method: 'DELETE' },
    ).catch(() => undefined);
    for (const id of [docLiberado.id, docSegredo.id, pastaLivre.id, pastaSecreta.id]) {
      await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?id=eq.${id}`, {
        method: 'DELETE',
        headers: { ...headersMestre, Prefer: 'return=minimal' },
      }).catch(() => undefined);
    }
  }
});

// ---------- helpers ----------

async function headersDe(email: string) {
  const sessao = await sessaoLocal(email);
  return headersRest(String(sessao.access_token));
}

async function rest<T = unknown>(caminho: string, headers: Record<string, string>, init?: RequestInit): Promise<T> {
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    ...init,
    headers: {
      ...headers,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(init?.headers ?? {}),
    },
  });
  if (!resposta.ok) throw new Error(`${caminho}: ${resposta.status} ${await resposta.text()}`);
  const texto = await resposta.text();
  return (texto ? JSON.parse(texto) : null) as T;
}

async function pcAtivoDoJogador(): Promise<string> {
  const sessao = await sessaoLocal(JOGADOR!);
  const [pc] = (await rest(
    `personagens?dono_email=eq.${encodeURIComponent(JOGADOR!)}&tipo=eq.PC&ativo=eq.true&select=id&limit=1`,
    headersRest(String(sessao.access_token)),
  )) as { id: string }[];
  if (!pc) throw new Error('Jogador de teste sem PC ativo.');
  return pc.id;
}

async function entrarComo(page: Page, email: string) {
  const sessao = await sessaoLocal(email);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
}

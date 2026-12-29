import { expect, test, type Page } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  enviarImagemTeste,
  envLocal,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';

// F7.2 — a aba Lore do jogador mostra os documentos da lore liberados para
// a ficha dele como referência viva: conteúdo atual, caminho, e a revogação
// tira o item da lista.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');

test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

test('lore liberada aparece viva na aba Lore e some ao revogar', async ({ page }) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const nomeMundo = `MundoVivo ${sufixo}`;
  const nomeDoc = `DocVivo ${sufixo}`;
  const pcId = await pcAtivoDoJogador();

  const headersMestre = await headersDe(MESTRE);
  const [mundo] = await rest<{ id: string }[]>('nos_lore', headersMestre, {
    method: 'POST',
    body: JSON.stringify({ tipo: 'pasta', titulo: nomeMundo }),
  });
  const [doc] = await rest<{ id: string }[]>('nos_lore', headersMestre, {
    method: 'POST',
    body: JSON.stringify({
      tipo: 'documento',
      titulo: nomeDoc,
      pai_id: mundo.id,
      conteudo_md: 'Versão um do documento',
    }),
  });
  // Liberação recursiva do mundo inteiro para o PC do jogador.
  await rest('liberacoes_lore', headersMestre, {
    method: 'POST',
    body: JSON.stringify({ no_id: mundo.id, personagem_id: pcId, modo: 'recursivo' }),
  });

  await entrarComoJogador(page);
  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Conhecimentos', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Lore', exact: true })).toBeVisible({ timeout: 30_000 });

    const secao = page.locator('.aba-conhecimentos__grupo', { hasText: 'Liberados na lore' });
    const item = secao.locator('.aba-conhecimentos__item', { hasText: nomeDoc });
    await expect(item).toBeVisible({ timeout: 15_000 });
    await expect(item.getByText('Versão um do documento')).toBeVisible();
    // O caminho mostra de qual pasta do mundo o documento veio.
    await expect(item).toContainText(`${nomeMundo} > ${nomeDoc}`);

    // Referência viva: o mestre edita e o jogador vê a versão nova.
    await rest(`nos_lore?id=eq.${doc.id}`, headersMestre, {
      method: 'PATCH',
      body: JSON.stringify({ conteudo_md: 'Versão dois do documento' }),
    });
    await page.reload();
    await page.getByRole('button', { name: 'Conhecimentos', exact: true }).click();
    await expect(
      page.locator('.aba-conhecimentos__item', { hasText: nomeDoc }).getByText('Versão dois do documento'),
    ).toBeVisible({ timeout: 15_000 });

    // Revogação: o item some da aba.
    await rest(
      `liberacoes_lore?no_id=eq.${mundo.id}&personagem_id=eq.${pcId}`,
      headersMestre,
      { method: 'DELETE' },
    );
    await page.reload();
    await page.getByRole('button', { name: 'Conhecimentos', exact: true }).click();
    await expect(
      page.locator('.aba-conhecimentos__item', { hasText: nomeDoc }),
    ).toHaveCount(0, { timeout: 15_000 });
  } finally {
    await rest(`liberacoes_lore?personagem_id=eq.${pcId}&no_id=in.(${mundo.id},${doc.id})`, headersMestre, {
      method: 'DELETE',
    }).catch(() => undefined);
    for (const id of [doc.id, mundo.id]) {
      await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?id=eq.${id}`, {
        method: 'DELETE',
        headers: { ...headersMestre, Prefer: 'return=minimal' },
      }).catch(() => undefined);
    }
  }
});

test('a imagem dentro do texto aparece para o jogador e para o mestre', async ({ page, browser }) => {
  test.setTimeout(120_000);
  const s = Date.now().toString(36);
  const headers = await headersDe(MESTRE);
  const pcId = await pcAtivoDoJogador();
  const midiaId = await enviarImagemTeste(headers.Authorization.replace('Bearer ', ''), `E2E Texto ${s}`, 'e2e-texto');
  const [pasta] = await rest<{ id: string }[]>('nos_lore', headers, {
    method: 'POST',
    body: JSON.stringify({ tipo: 'pasta', titulo: `MundoImg ${s}` }),
  });
  const [doc] = await rest<{ id: string }[]>('nos_lore', headers, {
    method: 'POST',
    body: JSON.stringify({
      tipo: 'documento',
      titulo: `DocImgTexto ${s}`,
      pai_id: pasta.id,
      conteudo_md: `Veja o mapa\n\n![mapa ${s}](midia:${midiaId})`,
    }),
  });
  const aberta = (pagina: Page) =>
    expect
      .poll(
        () =>
          pagina
            .getByRole('img', { name: `mapa ${s}` })
            .evaluateAll((imgs) => imgs.map((img) => (img as HTMLImageElement).naturalWidth)),
        { timeout: 20_000 },
      )
      .toEqual([1]);

  const doMestre = await browser.newPage();
  try {
    await rest('liberacoes_lore', headers, {
      method: 'POST',
      body: JSON.stringify({ no_id: doc.id, personagem_id: pcId, modo: 'so_no' }),
    });
    await entrarComoJogador(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Conhecimentos', exact: true }).click();
    await expect(page.getByText('Veja o mapa')).toBeVisible({ timeout: 15_000 });
    await aberta(page);

    await doMestre.addInitScript(
      ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
      { chave: chaveSessao(), valor: await sessaoLocal(MESTRE) },
    );
    await doMestre.goto('/');
    await doMestre.getByRole('button', { name: 'Lore' }).click();
    await doMestre.getByLabel('Buscar na lore').fill(`DocImgTexto ${s}`);
    await doMestre.getByRole('button', { name: `DocImgTexto ${s}` }).first().click();
    await aberta(doMestre);
  } finally {
    await doMestre.close();
    for (const caminho of [`liberacoes_lore?no_id=eq.${doc.id}`, `nos_lore?id=eq.${doc.id}`, `nos_lore?id=eq.${pasta.id}`, `midias?id=eq.${midiaId}`]) {
      await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, { method: 'DELETE', headers });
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

async function entrarComoJogador(page: Page) {
  const sessao = await sessaoLocal(JOGADOR!);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
}

import { expect, test, type Page } from '@playwright/test';
import {
  chaveSessao,
  headersRest,
  sessaoLocal,
  SUPABASE_URL,
} from './supabaseLocal';

// F6.11 — paginação nas listas da lore: filhos de uma pasta (20 por página,
// ordem preservada) e a lista "Sem data" da linha do tempo.

const MESTRE = 'unipolaris@gmail.com';

test.skip(!SUPABASE_URL, 'Supabase local não configurado.');

test('pasta com mais de 20 documentos pagina sem perder a ordem', async ({ page }) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const nomePasta = `PagE2E Pasta ${sufixo}`;
  const prefixo = `PagE2E Doc ${sufixo}`;
  const ids: string[] = [];

  const headers = await headersDe(MESTRE);
  const [pasta] = await rest<{ id: string }[]>('nos_lore', headers, {
    method: 'POST',
    body: JSON.stringify({ tipo: 'pasta', titulo: nomePasta }),
  });
  // 21 documentos sem data: a ordem é `ordem` depois `titulo` — o prefixo
  // comum com número de dois dígitos mantém a ordem alfabética = numérica.
  for (let i = 1; i <= 21; i++) {
    const [doc] = await rest<{ id: string }[]>('nos_lore', headers, {
      method: 'POST',
      body: JSON.stringify({
        tipo: 'documento',
        titulo: `${prefixo} ${String(i).padStart(2, '0')}`,
        pai_id: pasta.id,
      }),
    });
    ids.push(doc.id);
  }

  await entrar(page);
  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Lore' }).click();
    await expect(page.getByRole('heading', { name: 'Lore' })).toBeVisible({ timeout: 30_000 });

    const bloco = blocoDaPasta(page, nomePasta);
    const primeiro = `${prefixo} 01`;
    const ultimo = `${prefixo} 21`;

    // Página 1: os 20 primeiros na ordem; o 21 fica na página 2.
    await expect(bloco.locator('.lore-no__titulo', { hasText: primeiro })).toBeVisible({ timeout: 15_000 });
    await expect(bloco.locator('.lore-no__titulo', { hasText: ultimo })).toHaveCount(0);
    const paginacao = bloco.locator('nav.paginacao');
    await expect(paginacao.getByText('Página 1 de 2')).toBeVisible();

    await paginacao.getByRole('button', { name: 'Próxima' }).click();
    await expect(bloco.locator('.lore-no__titulo', { hasText: ultimo })).toBeVisible();
    await expect(bloco.locator('.lore-no__titulo', { hasText: primeiro })).toHaveCount(0);
    await expect(paginacao.getByText('Página 2 de 2')).toBeVisible();

    // A lista "Sem data" da linha do tempo também pagina.
    await page.getByRole('tab', { name: 'Linha do tempo' }).click();
    const semData = page.locator('.linha-tempo__sem-data');
    await expect(semData.locator('nav.paginacao')).toBeVisible({ timeout: 15_000 });
    await semData.locator('nav.paginacao').getByRole('button', { name: 'Próxima' }).click();
    await expect(semData.locator('nav.paginacao')).toContainText('Página 2 de');
  } finally {
    for (const id of ids) {
      await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?id=eq.${id}`, {
        method: 'DELETE',
        headers: { ...headers, Prefer: 'return=minimal' },
      }).catch(() => undefined);
    }
    await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?id=eq.${pasta.id}`, {
      method: 'DELETE',
      headers: { ...headers, Prefer: 'return=minimal' },
    }).catch(() => undefined);
  }
});

// ---------- helpers ----------

async function headersDe(email: string) {
  const sessao = await sessaoLocal(email);
  return headersRest(String(sessao.access_token));
}

async function rest<T>(caminho: string, headers: Record<string, string>, init?: RequestInit): Promise<T> {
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

async function entrar(page: Page) {
  const sessao = await sessaoLocal(MESTRE);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
}

// O <li> da pasta contém a subárvore inteira; last() pega o descendente
// mais profundo que contém a linha da pasta.
function blocoDaPasta(page: Page, titulo: string) {
  const re = new RegExp(`^${titulo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`);
  return page
    .locator('.lore-no', {
      has: page.locator('.lore-no__linha', {
        has: page.locator('.lore-no__titulo', { hasText: re }),
      }),
    })
    .last();
}

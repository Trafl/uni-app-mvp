import { expect, test, type Page } from '@playwright/test';
import {
  chaveSessao,
  headersRest,
  sessaoLocal,
  SUPABASE_URL,
} from './supabaseLocal';

// F6.10 — busca na aba Lore pelo título, com o caminho de cada nó.

const MESTRE = 'unipolaris@gmail.com';

test.skip(!SUPABASE_URL, 'Supabase local não configurado.');

test('busca encontra documento em pasta aninhada e mostra o caminho', async ({ page }) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const nomeMundo = `BuscaMundo ${sufixo}`;
  const nomeReino = `BuscaReino ${sufixo}`;
  const nomeDoc = `BuscaDoc ${sufixo}`;

  const headers = await headersDe(MESTRE);
  const [mundo] = await rest<{ id: string }[]>('nos_lore', headers, {
    method: 'POST',
    body: JSON.stringify({ tipo: 'pasta', titulo: nomeMundo }),
  });
  const [reino] = await rest<{ id: string }[]>('nos_lore', headers, {
    method: 'POST',
    body: JSON.stringify({ tipo: 'pasta', titulo: nomeReino, pai_id: mundo.id }),
  });
  const [doc] = await rest<{ id: string }[]>('nos_lore', headers, {
    method: 'POST',
    body: JSON.stringify({ tipo: 'documento', titulo: nomeDoc, pai_id: reino.id }),
  });

  await entrar(page);
  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Lore' }).click();
    await expect(page.getByRole('heading', { name: 'Lore' })).toBeVisible({ timeout: 30_000 });

    await page.getByLabel('Buscar na lore').fill(nomeDoc);
    const item = page.locator('.lore-busca__item', { hasText: nomeDoc });
    await expect(item).toBeVisible({ timeout: 15_000 });
    // O caminho mostra a hierarquia completa da pasta até o documento.
    await expect(item.locator('.lore-busca__caminho')).toContainText(
      `${nomeMundo} > ${nomeReino} > ${nomeDoc}`,
    );

    // Clicar no documento abre o editor.
    await item.getByRole('button', { name: nomeDoc }).click();
    await expect(page.locator('.lore-documento textarea')).toBeVisible({ timeout: 15_000 });

    // Busca sem resultado avisa.
    await page.getByLabel('Buscar na lore').fill('zzz-inexistente-zzz');
    await expect(page.getByText('Nenhum nó encontrado.')).toBeVisible();
  } finally {
    for (const id of [doc.id, reino.id, mundo.id]) {
      await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?id=eq.${id}`, {
        method: 'DELETE',
        headers: { ...headers, Prefer: 'return=minimal' },
      }).catch(() => undefined);
    }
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

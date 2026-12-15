import { expect, test, type Page } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  chaveSessao,
  headersRest,
  sessaoLocal,
  SUPABASE_URL,
} from './supabaseLocal';

// F6.6 — ícone de pasta (32×32), capa de documento (toque amplia em tela
// cheia) e "Inserir imagem" gravando midia:ID no texto do documento.

const MESTRE = 'pivolluz@gmail.com';

test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');

test('ícone na árvore, capa com tela cheia e inserir imagem no texto', async ({ page }) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const nomePasta = `LoreImg ${sufixo}`;
  const nomeDoc = `DocImg ${sufixo}`;
  const nomeImagem = `E2E Capa ${sufixo}`;

  const sessao = await sessaoLocal(MESTRE);
  const token = String(sessao.access_token);
  const headers = headersRest(token);

  // Mídia real via Edge Function (único caminho de upload).
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );
  const formulario = new FormData();
  formulario.append('file', new Blob([png], { type: 'image/png' }), 'e2e-capa.png');
  formulario.append('thumbnail', new Blob([png], { type: 'image/png' }), 'e2e-capa-mini.png');
  formulario.append('nome', nomeImagem);
  formulario.append('etiquetas', JSON.stringify(['e2e']));
  formulario.append('tipo', 'ilustracao');
  const envio = await fetch(`${SUPABASE_URL}/functions/v1/validar-upload-imagem`, {
    method: 'POST',
    headers: { apikey: CHAVE_PUBLICA!, Authorization: `Bearer ${token}` },
    body: formulario,
  });
  const corpoEnvio = await envio.text();
  expect(envio.ok, corpoEnvio).toBeTruthy();
  const midiaId = (JSON.parse(corpoEnvio) as { id: string }).id;

  // Pasta com ícone e documento com capa (midia_id direto, como a UI faria).
  const [pasta] = await rest<{ id: string }[]>('nos_lore', headers, {
    method: 'POST',
    body: JSON.stringify({ tipo: 'pasta', titulo: nomePasta, midia_id: midiaId }),
  });
  const [doc] = await rest<{ id: string }[]>('nos_lore', headers, {
    method: 'POST',
    body: JSON.stringify({ tipo: 'documento', titulo: nomeDoc, pai_id: pasta.id, midia_id: midiaId }),
  });

  await entrar(page);
  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Lore' }).click();
    await expect(page.getByRole('heading', { name: 'Lore' })).toBeVisible({ timeout: 30_000 });

    // Ícone de pasta 32×32 na linha da árvore.
    const linhaPasta = linhaCom(page, nomePasta);
    await expect(linhaPasta.locator('img.lore-no__icone')).toBeVisible({ timeout: 15_000 });

    // Abre o documento: capa no topo, toque amplia em tela cheia.
    await linhaCom(page, nomeDoc).locator('.lore-no__titulo').click();
    const capa = page.locator('.lore-documento__capa img');
    await expect(capa).toBeVisible({ timeout: 15_000 });
    await page.locator('.lore-documento__capa').click();
    await expect(page.locator('.lore-capa-ampliada')).toBeVisible();
    await page.locator('.lore-capa-ampliada').click();
    await expect(page.locator('.lore-capa-ampliada')).toHaveCount(0);

    // "Inserir imagem" abre o seletor; escolher da biblioteca grava midia:ID.
    await page.getByRole('button', { name: 'Inserir imagem' }).click();
    await expect(page.getByRole('tab', { name: 'Minhas imagens' })).toBeVisible({ timeout: 15_000 });
    await page.getByRole('tab', { name: 'Minhas imagens' }).click();
    await page.getByLabel('Buscar por nome ou etiqueta').fill(nomeImagem);
    await page
      .locator('.seletor-imagens__cartao', { hasText: nomeImagem })
      .getByRole('button', { name: 'Selecionar imagem' })
      .click();
    await expect(page.locator('.lore-documento textarea')).toHaveValue(
      new RegExp(`midia:${midiaId}`),
      { timeout: 15_000 },
    );
  } finally {
    // Limpeza: documentos primeiro (pai_id), depois a pasta e a mídia.
    for (const id of [doc.id, pasta.id]) {
      await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?id=eq.${id}`, {
        method: 'DELETE',
        headers: { ...headers, Prefer: 'return=minimal' },
      }).catch(() => undefined);
    }
    await fetch(`${SUPABASE_URL}/rest/v1/midias?id=eq.${midiaId}`, {
      method: 'DELETE',
      headers: { ...headers, Prefer: 'return=minimal' },
    }).catch(() => undefined);
  }
});

// ---------- helpers ----------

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

function linhaCom(page: Page, titulo: string) {
  const re = new RegExp(`^${titulo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`);
  return page.locator('.lore-no__linha', {
    has: page.locator('.lore-no__titulo', { hasText: re }),
  });
}

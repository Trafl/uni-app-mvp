import { expect, test, type Page } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';

// F7.1/F7.2 — conhecimentos do jogador e lore liberada: CRUD na aba Lore da
// própria ficha, com texto e imagens embutidas (o E2E cobre o CRUD; a imagem
// embutida segue o mesmo EditorTextoImagem das anotações, coberto na F3.x).

const EMAIL = envLocal('UNI_EMAIL');

test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !EMAIL, 'Supabase local ou UNI_EMAIL não configurado.');

test('conhecimento do jogador: criar, editar e apagar', async ({ page }) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const titulo = `Conhecimento E2E ${sufixo}`;
  const pcId = await pcAtivoDoJogador();

  await entrarComoJogador(page);
  page.on('dialog', (dialogo) => void dialogo.accept());

  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Lore' }).click();
    await expect(page.getByRole('heading', { name: 'Lore', exact: true })).toBeVisible({ timeout: 30_000 });

    // Cria um conhecimento com texto.
    await page.getByRole('button', { name: 'Novo conhecimento' }).click();
    await page.getByLabel('Título').fill(titulo);
    await page.locator('.aba-conhecimentos form.lore-form textarea').fill('Anotações do jogador');
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();

    const item = page.locator('.aba-conhecimentos__item', { hasText: titulo });
    await expect(item).toBeVisible({ timeout: 15_000 });
    await expect(item.getByText('Anotações do jogador')).toBeVisible();

    // Edita o conteúdo.
    await item.getByRole('button', { name: 'Editar' }).click();
    await page.locator('.aba-conhecimentos form.lore-form textarea').fill('Texto atualizado');
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await expect(item.getByText('Texto atualizado')).toBeVisible({ timeout: 15_000 });

    // Apaga.
    await item.getByRole('button', { name: 'Apagar' }).click();
    await expect(item).toHaveCount(0, { timeout: 15_000 });
  } finally {
    // Limpa o que o teste criou (e restos de runs abortadas).
    const sessao = await sessaoLocal(EMAIL!);
    await fetch(
      `${SUPABASE_URL}/rest/v1/conhecimentos?personagem_id=eq.${pcId}&titulo=like.Conhecimento%20E2E*`,
      { method: 'DELETE', headers: headersRest(String(sessao.access_token)) },
    );
  }
});

// ---------- helpers ----------

async function pcAtivoDoJogador(): Promise<string> {
  const sessao = await sessaoLocal(EMAIL!);
  const resposta = await fetch(
    `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(EMAIL!)}&tipo=eq.PC&ativo=eq.true&select=id&limit=1`,
    { headers: headersRest(String(sessao.access_token)) },
  );
  const [pc] = (await resposta.json()) as { id: string }[];
  if (!pc) throw new Error('Jogador de teste sem PC ativo.');
  return pc.id;
}

async function entrarComoJogador(page: Page) {
  const sessao = await sessaoLocal(EMAIL!);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
}

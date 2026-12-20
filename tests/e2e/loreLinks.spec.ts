import { expect, test, type Page } from '@playwright/test';
import {
  chaveSessao,
  headersRest,
  sessaoLocal,
  SUPABASE_URL,
} from './supabaseLocal';

// F6.4 — comando `/` nos documentos da lore: busca no índice local
// (nós com caminho, PCs, NPCs e itens), gravação como lore:ID e
// sincronização da tabela links no salvamento.

const MESTRE = 'unipolaris@gmail.com';

test('comando / insere link lore:ID e sincroniza a tabela links', async ({ page }) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const nomePasta = `LoreLink ${sufixo}`;
  const nomeAlvo = `AlvoLink ${sufixo}`;
  const nomeOrigem = `OrigemLink ${sufixo}`;

  await entrar(page, MESTRE);

  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Lore' }).click();
    await expect(page.getByRole('heading', { name: 'Lore' })).toBeVisible({ timeout: 30_000 });

    await criarPasta(page, nomePasta);
    // Documento de destino do link.
    await linhaCom(page, nomePasta).getByRole('button', { name: /^Ações de / }).click();
    await page.getByRole('menuitem', { name: 'Novo documento aqui', exact: true }).click();
    await page.getByLabel('Título do documento').fill(nomeAlvo);
    await formAberto(page).getByRole('button', { name: 'Criar' }).click();
    await expect(linhaCom(page, nomeAlvo)).toBeVisible({ timeout: 15_000 });
    // Documento de origem (onde o link será digitado).
    await linhaCom(page, nomePasta).getByRole('button', { name: /^Ações de / }).click();
    await page.getByRole('menuitem', { name: 'Novo documento aqui', exact: true }).click();
    await page.getByLabel('Título do documento').fill(nomeOrigem);
    await formAberto(page).getByRole('button', { name: 'Criar' }).click();
    await expect(linhaCom(page, nomeOrigem)).toBeVisible({ timeout: 15_000 });

    // Abre o editor do documento de origem e digita / para buscar.
    await linhaCom(page, nomeOrigem).locator('.lore-no__titulo', { hasText: nomeOrigem }).click();
    const editor = page.locator('.lore-documento textarea');
    await editor.pressSequentially(`Antes do link. /${nomeAlvo.slice(0, 8)}`);

    // A lista do comando / aparece filtrada; escolhe o alvo.
    const opcao = page.locator('.comando-link__item', { hasText: nomeAlvo });
    await expect(opcao).toBeVisible({ timeout: 20_000 });
    await opcao.click();

    // O texto gravado tem a referência interna lore:ID.
    await expect(editor).toHaveValue(new RegExp(`\\[${nomeAlvo}\\]\\(lore:[0-9a-f-]+\\)`));

    await formAberto(page).getByRole('button', { name: 'Salvar' }).click();
    await expect(editor).toHaveCount(0, { timeout: 15_000 });

    // A tabela links foi sincronizada: uma linha origem=doc → destino=no alvo.
    const headers = await headersDe(MESTRE);
    const ids = await idsPorTitulo([nomeAlvo, nomeOrigem]);
    const [idAlvo, idOrigem] = ids;
    const resposta = await fetch(
      `${SUPABASE_URL}/rest/v1/links?origem_tipo=eq.no&origem_id=eq.${idOrigem}&select=destino_tipo,destino_id`,
      { headers },
    );
    const links = (await resposta.json()) as { destino_tipo: string; destino_id: string }[];
    expect(links).toEqual([{ destino_tipo: 'no', destino_id: idAlvo }]);

    // E o conteúdo guarda lore:ID (não caminho de pasta).
    const noResposta = await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?id=eq.${idOrigem}&select=conteudo_md`, {
      headers,
    });
    const [no] = (await noResposta.json()) as { conteudo_md: string }[];
    expect(no.conteudo_md).toContain(`(lore:${idAlvo})`);
  } finally {
    await limparTeste([nomePasta, nomeAlvo, nomeOrigem]);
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

async function limparTeste(titulos: string[]) {
  const headers = await headersDe(MESTRE);
  const ids = await idsPorTitulo(titulos).catch(() => [] as string[]);
  for (const id of ids) {
    await fetch(`${SUPABASE_URL}/rest/v1/links?origem_tipo=eq.no&origem_id=eq.${id}`, {
      method: 'DELETE',
      headers,
    });
    await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?id=eq.${id}`, { method: 'DELETE', headers });
  }
}

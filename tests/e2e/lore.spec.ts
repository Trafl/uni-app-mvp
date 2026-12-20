import { expect, test, type Page } from '@playwright/test';
import {
  chaveSessao,
  headersRest,
  sessaoLocal,
  SUPABASE_URL,
} from './supabaseLocal';

// F6.2 — árvore de lore do mestre: criar pasta/documento, renomear,
// mover e apagar pasta com documentos (destino ou nome digitado).

const EMAIL_MESTRE = 'unipolaris@gmail.com';

test('árvore de lore: criar, editar, mover e apagar', async ({ page }) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const nomePasta = `LoreE2E ${sufixo}`;
  const nomeDoc = `DocE2E ${sufixo}`;
  const nomePastaDestino = `LoreDest ${sufixo}`;

  await entrarComoMestre(page);

  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Lore' }).click();
    await expect(page.getByRole('heading', { name: 'Lore' })).toBeVisible({ timeout: 30_000 });

    // Cria pasta na raiz.
    await criarPasta(page, nomePasta);
    const linhaPasta = linhaCom(page, nomePasta);

    // Cria documento dentro dela e edita o conteúdo.
    await linhaPasta.getByRole('button', { name: /^Ações de / }).click();
    await page.getByRole('menuitem', { name: 'Novo documento aqui', exact: true }).click();
    await page.getByLabel('Título do documento').fill(nomeDoc);
    await formAberto(page).getByRole('button', { name: 'Criar' }).click();
    const linhaDoc = linhaCom(page, nomeDoc);
    await expect(linhaDoc).toBeVisible({ timeout: 15_000 });
    await linhaDoc.locator('.lore-no__titulo', { hasText: nomeDoc }).click();
    await page.locator('.lore-documento textarea').fill('# Conteúdo de teste');
    await formAberto(page).getByRole('button', { name: 'Salvar' }).click();
    // Salvar fecha o editor; reabre para conferir o conteúdo gravado.
    await expect(page.locator('.lore-documento textarea')).toHaveCount(0, { timeout: 15_000 });
    await linhaCom(page, nomeDoc).locator('.lore-no__titulo', { hasText: nomeDoc }).click();
    await expect(page.locator('.lore-documento textarea')).toHaveValue('# Conteúdo de teste');
    await formAberto(page).getByRole('button', { name: 'Fechar' }).click();

    // Renomeia o documento.
    const novoNomeDoc = `DocRenomeado ${sufixo}`;
    await linhaCom(page, nomeDoc).getByRole('button', { name: /^Ações de / }).click();
    await page.getByRole('menuitem', { name: 'Renomear', exact: true }).click();
    await page.getByLabel('Novo nome').fill(novoNomeDoc);
    await formAberto(page).getByRole('button', { name: 'Salvar' }).click();
    await expect(linhaCom(page, novoNomeDoc)).toBeVisible({ timeout: 15_000 });

    // Cria a pasta de destino na raiz e move o documento para ela.
    await criarPasta(page, nomePastaDestino);
    await linhaCom(page, novoNomeDoc).getByRole('button', { name: /^Ações de / }).click();
    await page.getByRole('menuitem', { name: 'Mover', exact: true }).click();
    await page.getByLabel('Mover para a pasta').selectOption({ label: nomePastaDestino });
    await formAberto(page).getByRole('button', { name: 'Mover', exact: true }).click();
    // O documento aparece dentro da subárvore da pasta de destino.
    await expect(
      blocoDaPasta(page, nomePastaDestino).locator('.lore-no__linha', { hasText: novoNomeDoc }),
    ).toBeVisible({ timeout: 15_000 });

    // Apaga a pasta original (sem documentos) — exclusão direta.
    await linhaCom(page, nomePasta).getByRole('button', { name: /^Ações de / }).click();
    await page.getByRole('menuitem', { name: 'Apagar', exact: true }).click();
    await formAberto(page).getByRole('button', { name: 'Confirmar exclusão' }).click();
    await expect(linhaCom(page, nomePasta)).toHaveCount(0, { timeout: 15_000 });
  } finally {
    await limparLoreDoTeste();
  }
});

test('apagar pasta com documentos exige destino ou nome digitado', async ({ page }) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const nomePasta = `LoreFull ${sufixo}`;
  const nomeDoc = `DocFull ${sufixo}`;
  const nomeDestino = `LoreFullDest ${sufixo}`;

  await entrarComoMestre(page);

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
    await criarPasta(page, nomeDestino);

    // Caminho 1: mover os documentos para a pasta de destino.
    await linhaCom(page, nomePasta).getByRole('button', { name: /^Ações de / }).click();
    await page.getByRole('menuitem', { name: 'Apagar', exact: true }).click();
    await expect(page.getByText(/tem 1 documento/)).toBeVisible();
    await expect(formAberto(page).getByRole('button', { name: 'Confirmar' })).toBeDisabled();
    await page.getByLabel('Pasta de destino').selectOption({ label: nomeDestino });
    await formAberto(page).getByRole('button', { name: 'Confirmar' }).click();
    await expect(linhaCom(page, nomePasta)).toHaveCount(0, { timeout: 15_000 });
    // O documento sobreviveu na pasta de destino.
    await expect(
      blocoDaPasta(page, nomeDestino).locator('.lore-no__linha', { hasText: nomeDoc }),
    ).toBeVisible({ timeout: 15_000 });

    // Caminho 2: apagar tudo digitando o nome (pasta + doc recriados).
    await criarPasta(page, nomePasta);
    await linhaCom(page, nomePasta).getByRole('button', { name: /^Ações de / }).click();
    await page.getByRole('menuitem', { name: 'Novo documento aqui', exact: true }).click();
    await page.getByLabel('Título do documento').fill(`${nomeDoc}2`);
    await formAberto(page).getByRole('button', { name: 'Criar' }).click();
    await expect(linhaCom(page, `${nomeDoc}2`)).toBeVisible({ timeout: 15_000 });
    await linhaCom(page, nomePasta).getByRole('button', { name: /^Ações de / }).click();
    await page.getByRole('menuitem', { name: 'Apagar', exact: true }).click();
    await page.locator('.lore-form label', { hasText: 'Apagar tudo' }).click();
    await page.getByLabel(`Digite "${nomePasta}" para confirmar`).fill('errado');
    await expect(formAberto(page).getByRole('button', { name: 'Confirmar' })).toBeDisabled();
    await page.getByLabel(`Digite "${nomePasta}" para confirmar`).fill(nomePasta);
    await formAberto(page).getByRole('button', { name: 'Confirmar' }).click();
    await expect(linhaCom(page, nomePasta)).toHaveCount(0, { timeout: 15_000 });
    await expect(linhaCom(page, `${nomeDoc}2`)).toHaveCount(0);
  } finally {
    await limparLoreDoTeste();
  }
});

// ---------- helpers ----------

async function entrarComoMestre(page: Page) {
  const sessao = await sessaoLocal(EMAIL_MESTRE);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
}

function linhaCom(page: Page, titulo: string) {
  // Ancora no título do nó para não confundir "Pasta" com "DocPasta2".
  const re = new RegExp(`^${titulo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`);
  return page.locator('.lore-no__linha', {
    has: page.locator('.lore-no__titulo', { hasText: re }),
  });
}

// O formulário de edição/criação aberto no momento (só um por vez).
function formAberto(page: Page) {
  return page.locator('form.lore-form, .lore-form').last();
}

// O <li> da pasta contém a subárvore inteira; last() pega o descendente
// mais profundo que contém a linha da pasta (a própria pasta, que é raiz).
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

async function criarPasta(page: Page, nome: string) {
  await page.getByRole('button', { name: 'Nova pasta' }).click();
  await page.getByLabel('Nome da pasta').fill(nome);
  await formAberto(page).getByRole('button', { name: 'Criar' }).click();
  await expect(linhaCom(page, nome)).toBeVisible({ timeout: 15_000 });
}

// Limpa pela API REST tudo que os testes criaram (nós com título
// Lore*/Doc* de teste), apagando links e referências como a interface faz.
async function limparLoreDoTeste() {
  const sessao = await sessaoLocal(EMAIL_MESTRE);
  const headers = headersRest(sessao.access_token as string);
  const ehTeste = (t: string) =>
    /^(LoreE2E|LoreDest|LoreFull|LoreFullDest|DocE2E|DocRenomeado|DocFull)/.test(t);
  const nos: { id: string; titulo: string }[] = [];
  for (const filtro of ['titulo=ilike.Lore*', 'titulo=ilike.Doc*']) {
    const resposta = await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?${filtro}&select=id,titulo`, {
      headers,
    });
    if (!resposta.ok) throw new Error(`listar lore falhou: ${resposta.status}`);
    nos.push(...((await resposta.json()) as { id: string; titulo: string }[]).filter((n) => ehTeste(n.titulo)));
  }
  // Apaga em voltas: documentos primeiro na prática, mas pastas com filhos
  // falham por FK e são retentadas até sobrarem só folhas.
  for (let volta = 0; volta < 6 && nos.length > 0; volta++) {
    const restantes: typeof nos = [];
    for (const no of nos.splice(0)) {
      const resposta = await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?id=eq.${no.id}`, {
        method: 'DELETE',
        headers,
      });
      if (!resposta.ok) {
        restantes.push(no);
        continue;
      }
      await fetch(`${SUPABASE_URL}/rest/v1/links?origem_tipo=eq.no&origem_id=eq.${no.id}`, {
        method: 'DELETE',
        headers,
      });
      await fetch(
        `${SUPABASE_URL}/rest/v1/midia_referencias?origem_tipo=eq.no_lore&origem_id=eq.${no.id}`,
        { method: 'DELETE', headers },
      );
    }
    nos.push(...restantes);
  }
}

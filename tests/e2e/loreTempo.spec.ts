import { expect, test, type Page } from '@playwright/test';
import {
  chaveSessao,
  headersRest,
  sessaoLocal,
  SUPABASE_URL,
} from './supabaseLocal';

// F6.7/F6.8 — linha do tempo da lore: eventos por ano (inclui negativo),
// lista "sem data", posicionamento antes/depois e arrastar.

const MESTRE = 'unipolaris@gmail.com';

test.skip(!SUPABASE_URL, 'Supabase local não configurado.');

test('linha do tempo: grupos por ano, sem data, posição e arrastar', async ({ page }) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const nomePasta = `Tempo ${sufixo}`;
  const nomes = {
    antigo: `EvAntigo ${sufixo}`,
    meio: `EvMeio ${sufixo}`,
    novo: `EvNovo ${sufixo}`,
    semData: `EvSemData ${sufixo}`,
  };

  const headers = await headersDe(MESTRE);
  const [pasta] = await rest<{ id: string }[]>('nos_lore', headers, {
    method: 'POST',
    body: JSON.stringify({ tipo: 'pasta', titulo: nomePasta }),
  });
  const docs = await rest<{ id: string; titulo: string }[]>('nos_lore', headers, {
    method: 'POST',
    body: JSON.stringify([
      {
        tipo: 'documento',
        titulo: nomes.antigo,
        pai_id: pasta.id,
        ano_mundo: -50,
        texto_data: '50 a.C.',
        posicao_ano: 1,
      },
      {
        tipo: 'documento',
        titulo: nomes.meio,
        pai_id: pasta.id,
        ano_mundo: 100,
        texto_data: 'Século I',
        posicao_ano: 1,
      },
      {
        tipo: 'documento',
        titulo: nomes.novo,
        pai_id: pasta.id,
        ano_mundo: 100,
        texto_data: 'Fim do século',
        posicao_ano: 2,
      },
      {
        tipo: 'documento',
        titulo: nomes.semData,
        pai_id: pasta.id,
        ano_mundo: null,
        texto_data: null,
        posicao_ano: null,
      },
    ]),
  });
  const idPorTitulo = new Map(docs.map((d) => [d.titulo, d.id]));

  await entrar(page);
  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Lore' }).click();
    await expect(page.getByRole('heading', { name: 'Lore' })).toBeVisible({ timeout: 30_000 });
    await page.getByRole('tab', { name: 'Linha do tempo' }).click();

    // Anos agrupados (negativo aparece como a.C.) e ordem por posição.
    // (Só os títulos deste run — sobras de runs abortadas podem coexistir.)
    await expect(page.getByRole('heading', { name: '-50 a.C.' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('heading', { name: '100 d.C.' })).toBeVisible();
    const titulos100 = page
      .locator('.linha-tempo__ano', { has: page.getByRole('heading', { name: '100 d.C.' }) })
      .locator('.linha-tempo__titulo');
    const ordemAno100 = async () =>
      (await titulos100.allTextContents()).filter((t) => t.includes(sufixo));
    expect(await ordemAno100()).toEqual([nomes.meio, nomes.novo]);

    // "Sem data" lista o documento sem ano.
    await expect(page.getByRole('heading', { name: 'Sem data' })).toBeVisible();
    await expect(
      page.locator('.linha-tempo__sem-data').getByRole('button', { name: new RegExp(nomes.semData) }),
    ).toBeVisible();

    // "Definir data" no sem-data: ano 100 e "depois de EvMeio" => entra no ano.
    await page
      .locator('.linha-tempo__sem-data .linha-tempo__evento', { hasText: nomes.semData })
      .getByRole('button', { name: 'Definir data' })
      .click();
    const formulario = page.locator('form.lore-form').last();
    await formulario.locator('input[type="number"]').fill('100');
    await formulario.locator('select').selectOption(`depois:${idPorTitulo.get(nomes.meio)}`);
    await formulario.getByRole('button', { name: 'Salvar' }).click();
    // Outros documentos sem data podem existir — some só o deste run.
    await expect(
      page.locator('.linha-tempo__sem-data .linha-tempo__evento', { hasText: nomes.semData }),
    ).toHaveCount(0, { timeout: 15_000 });
    await expect
      .poll(ordemAno100, { timeout: 15_000 })
      .toEqual([nomes.meio, nomes.semData, nomes.novo]);

    // Arrastar EvSemData para antes de EvMeio inverte a ordem dentro do ano.
    const itens100 = page
      .locator('.linha-tempo__ano', { has: page.getByRole('heading', { name: '100 d.C.' }) })
      .locator('.linha-tempo__evento');
    const origem = itens100.filter({ hasText: nomes.semData });
    const alvo = itens100.filter({ hasText: nomes.meio });
    await origem.dragTo(alvo, { targetPosition: { x: 5, y: 5 } });
    await expect
      .poll(ordemAno100, { timeout: 15_000 })
      .toEqual([nomes.semData, nomes.meio, nomes.novo]);
  } finally {
    for (const d of docs) {
      await fetch(`${SUPABASE_URL}/rest/v1/nos_lore?id=eq.${d.id}`, {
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

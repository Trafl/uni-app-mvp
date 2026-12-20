import { expect, test, type Page } from '@playwright/test';
import {
  chaveSessao,
  headersRest,
  sessaoLocal,
  SUPABASE_URL,
} from './supabaseLocal';

// F8.2 — lista de guias: mais recente em destaque, busca por título e
// paginação; duplicar cria cópia editável com o mesmo conteúdo.

const EMAIL_MESTRE = 'unipolaris@gmail.com';

test('lista de guias: destaque, busca, paginação e duplicar', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const sufixo = Date.now().toString(36);
  const sessao = await sessaoLocal(EMAIL_MESTRE);
  const headers = headersRest(String(sessao.access_token));
  const idsCriados: string[] = [];

  const rest = async (caminho: string, init?: RequestInit) => {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
      ...init,
      headers: { ...headers, ...(init?.headers ?? {}) },
    });
    const texto = await res.text();
    return texto ? JSON.parse(texto) : null;
  };

  await entrarComoMestre(page);

  // Limpa guias de runs anteriores para a contagem de páginas ser exata.
  await rest('links?origem_tipo=eq.guia', { method: 'DELETE' });
  await rest('guias_sessao', { method: 'DELETE' });

  try {
    // Semeia 21 guias via REST para forçar duas páginas (datas distintas e
    // recentes, para a ordenação e o "mais recente" serem determinísticos).
    const criados = (await rest('guias_sessao', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(
        Array.from({ length: 21 }, (_, i) => ({
          titulo: `GuiaPag ${sufixo} ${String(i + 1).padStart(2, '0')}`,
          data: `2026-12-${String(i + 1).padStart(2, '0')}`,
        })),
      ),
    })) as { id: string }[];
    idsCriados.push(...criados.map((g) => g.id));
    expect(criados).toHaveLength(21);

    // Guia "original" (o mais recente, fica na página 1) com conteúdo.
    const original = criados[20];
    await rest('guia_secoes', {
      method: 'POST',
      body: JSON.stringify({
        guia_id: original.id,
        tipo: 'sinopse',
        conteudo_md: 'Sinopse do guia original',
        ordem: 0,
      }),
    });
    const secoes = (await rest(
      `guia_secoes?guia_id=eq.${original.id}&select=id`,
    )) as { id: string }[];
    await rest('guia_itens', {
      method: 'POST',
      body: JSON.stringify({
        secao_id: secoes[0].id,
        texto: 'Item do checklist original',
        ordem: 0,
      }),
    });

    await page.goto('/');
    await page.getByRole('button', { name: 'Guia' }).click();
    await expect(
      page.getByRole('heading', { name: 'Guia da aventura' }),
    ).toBeVisible({ timeout: 30_000 });

    // Paginação: 21 itens → 2 páginas; o mais recente tem destaque.
    await expect(page.getByText('Página 1 de 2')).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator('.guia-item').first()).toContainText(
      'mais recente',
    );
    await page.getByRole('button', { name: 'Próxima' }).click();
    await expect(page.getByText('Página 2 de 2')).toBeVisible();
    // Página 1 tem os 20 mais recentes; a 2ª só o mais antigo (01).
    await expect(
      page.locator('.guia-item', { hasText: `GuiaPag ${sufixo} 21` }),
    ).toHaveCount(0);
    await expect(
      page.locator('.guia-item', { hasText: `GuiaPag ${sufixo} 01` }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Anterior' }).click();
    await expect(page.getByText('Página 1 de 2')).toBeVisible();

    // Busca filtra por título.
    await page.getByLabel('Buscar guia').fill(`GuiaPag ${sufixo} 07`);
    await expect(
      page.locator('.guia-item', { hasText: `GuiaPag ${sufixo} 07` }),
    ).toBeVisible();
    await expect(page.locator('.guia-item')).toHaveCount(1);
    await page.getByLabel('Buscar guia').fill('');
    await expect(page.getByText('Página 1 de 2')).toBeVisible();

    // Duplicar: cria "(cópia)" com o mesmo conteúdo e abre editável.
    const linhaOriginal = page
      .locator('.guia-lista__linha', {
        has: page.locator('.guia-item', {
          hasText: `GuiaPag ${sufixo} 21`,
          hasNotText: '(cópia)',
        }),
      })
      .first();
    await linhaOriginal.getByRole('button', { name: 'Duplicar' }).click();
    const itemCopia = page.locator('.guia-item', {
      hasText: `GuiaPag ${sufixo} 21 (cópia)`,
    });
    await expect(itemCopia).toBeVisible({ timeout: 15_000 });
    const copia = (await rest(
      `guias_sessao?titulo=eq.${encodeURIComponent(`GuiaPag ${sufixo} 21 (cópia)`)}&select=id`,
    )) as { id: string }[];
    idsCriados.push(copia[0].id);

    // A cópia abre com a seção copiada.
    if (
      !(await itemCopia.evaluate((el) =>
        el.classList.contains('guia-item--ativo'),
      ))
    ) {
      await itemCopia.click();
    }
    const secaoSinopse = page
      .locator('.guia-secao', {
        has: page.getByRole('heading', { name: 'Sinopse' }),
      })
      .last();
    await expect(secaoSinopse.locator('textarea')).toHaveValue(
      'Sinopse do guia original',
      { timeout: 15_000 },
    );
  } finally {
    for (const id of idsCriados) {
      const secoes = (await rest(
        `guia_secoes?guia_id=eq.${id}&select=id`,
      )) as { id: string }[];
      if (secoes.length) {
        await rest(
          `guia_itens?secao_id=in.(${secoes.map((s) => s.id).join(',')})`,
          { method: 'DELETE' },
        );
        await rest(`guia_secoes?guia_id=eq.${id}`, { method: 'DELETE' });
      }
      await rest(`guias_sessao?id=eq.${id}`, { method: 'DELETE' });
    }
  }
});

async function entrarComoMestre(page: Page) {
  const sessao = await sessaoLocal(EMAIL_MESTRE);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
}

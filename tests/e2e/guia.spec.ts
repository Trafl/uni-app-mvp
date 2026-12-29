import { expect, test, type Page } from '@playwright/test';
import {
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
  SUPABASE_URL,
} from './supabaseLocal';

// F8.1 — guia da aventura do mestre: criar guia com data, seções fixas
// editáveis com markdown, checklist marcável e exclusão. Jogador não vê.

const EMAIL_MESTRE = 'unipolaris@gmail.com';

test('guia da aventura: criar, editar seções, checklist e apagar', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const titulo = `GuiaE2E ${sufixo}`;
  const guiaIds: string[] = [];

  await entrarComoMestre(page);

  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Guia' }).click();
    await expect(
      page.getByRole('heading', { name: 'Guia da aventura' }),
    ).toBeVisible({ timeout: 30_000 });

    // Cria o guia: título + data da sessão.
    const novoGuia = page.locator('.guia-secao', { has: page.getByRole('heading', { name: 'Novo guia' }) });
    await novoGuia.getByLabel('Título').fill(titulo);
    await novoGuia.getByLabel('Data (opcional)').fill('2026-12-22');
    await novoGuia.getByRole('button', { name: 'Criar guia' }).click();

    const itemGuia = page.locator('.guia-item', { hasText: titulo });
    await expect(itemGuia).toBeVisible({ timeout: 15_000 });

    // O guia recém-criado já abre sozinho; se não estiver ativo, abre.
    if (!(await itemGuia.evaluate((el) => el.classList.contains('guia-item--ativo')))) {
      await itemGuia.click();
    }
    await expect(
      page.getByRole('heading', { name: 'Sinopse' }),
    ).toBeVisible({ timeout: 15_000 });
    for (const secao of [
      'Objetivos',
      'Cenas',
      'NPCs envolvidos',
      'Lore relacionada',
      'Itens e recompensas',
      'Checklist',
    ]) {
      await expect(
        page.getByRole('heading', { name: secao, exact: true }),
      ).toBeVisible();
    }

    // Edita a sinopse com markdown e link '/'.
    const secaoSinopse = page
      .locator('.guia-secao', { has: page.getByRole('heading', { name: 'Sinopse' }) })
      .last();
    await secaoSinopse.locator('textarea').fill('O grupo atravessa a ponte.');
    await secaoSinopse.getByRole('button', { name: 'Salvar' }).click();
    await expect(secaoSinopse.locator('textarea')).toHaveValue(
      'O grupo atravessa a ponte.',
      { timeout: 15_000 },
    );

    // Checklist: adiciona item, edita o texto e marca como feito.
    const secaoChecklist = page
      .locator('.guia-secao', { has: page.getByRole('heading', { name: 'Checklist' }) })
      .last();
    await secaoChecklist.getByRole('button', { name: 'Adicionar item' }).click();
    const linhaItem = secaoChecklist.locator('.guia-checklist__item').first();
    await expect(linhaItem).toBeVisible({ timeout: 15_000 });
    const campoTexto = linhaItem.locator('input[type="text"]');
    await campoTexto.fill('Preparar tokens da sessão');
    await campoTexto.blur();
    await expect(campoTexto).toHaveValue('Preparar tokens da sessão', {
      timeout: 15_000,
    });
    // O checkbox é controlado: o estado muda só após salvar e recarregar.
    await linhaItem.locator('input[type="checkbox"]').click();
    await expect(
      secaoChecklist.getByText('1 de 1 concluídos.'),
    ).toBeVisible({ timeout: 15_000 });

    // Confere no banco: guia com data, 7 seções e o item marcado.
    const guiaId = await idDoGuia(titulo);
    guiaIds.push(guiaId);
    const secoes = await restGet(`guia_secoes?guia_id=eq.${guiaId}&select=id,tipo`);
    expect(secoes).toHaveLength(7);
    const itens = await restGet(
      `guia_itens?secao_id=in.(${(secoes as { id: string }[])
        .map((s) => s.id)
        .join(',')})&select=texto,feito`,
    );
    expect(itens).toEqual([
      expect.objectContaining({ texto: 'Preparar tokens da sessão', feito: true }),
    ]);

    // Apaga o guia pela interface.
    await page.getByRole('button', { name: 'Apagar guia' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Apagar guia' }).click();
    await expect(itemGuia).toHaveCount(0, { timeout: 15_000 });
    guiaIds.length = 0; // já apagado
  } finally {
    // Limpeza via REST caso o teste tenha abortado no meio.
    for (const id of guiaIds) {
      const secoes = (await restGet(
        `guia_secoes?guia_id=eq.${id}&select=id`,
      )) as { id: string }[];
      if (secoes.length) {
        await restDel(
          `guia_itens?secao_id=in.(${secoes.map((s) => s.id).join(',')})`,
        );
        await restDel(`guia_secoes?guia_id=eq.${id}`);
      }
      await restDel(`guias_sessao?id=eq.${id}`);
    }
  }
});

test('guia da aventura: jogador não vê guias (RLS)', async () => {
  test.setTimeout(60_000);
  const emailJogador = envLocal('UNI_EMAIL');
  test.skip(!emailJogador, 'UNI_EMAIL não configurado.');

  // Cria um guia como mestre para ter o que o jogador tentaria ler.
  const sessaoMestre = await sessaoLocal(EMAIL_MESTRE);
  const headersMestre = headersRest(String(sessaoMestre.access_token));
  const titulo = `GuiaBloqueio ${Date.now().toString(36)}`;
  const criado = await fetch(`${SUPABASE_URL}/rest/v1/guias_sessao`, {
    method: 'POST',
    headers: { ...headersMestre, Prefer: 'return=representation' },
    body: JSON.stringify({ titulo, data: '2026-12-22' }),
  }).then((r) => r.json()) as { id: string }[];

  try {
    // Login do jogador e tentativa de leitura via REST com a sessão dele.
    const sessaoJogador = await sessaoLocal(emailJogador!);
    const headersJogador = headersRest(String(sessaoJogador.access_token));
    for (const tabela of ['guias_sessao', 'guia_secoes', 'guia_itens']) {
      const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${tabela}?select=*&limit=50`, {
        headers: headersJogador,
      });
      const corpo = (await resposta.json()) as unknown[];
      expect(corpo).toEqual([]);
    }
    void criado;
  } finally {
    if (criado?.[0]?.id) {
      await fetch(`${SUPABASE_URL}/rest/v1/guias_sessao?id=eq.${criado[0].id}`, {
        method: 'DELETE',
        headers: headersMestre,
      });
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

async function idDoGuia(titulo: string): Promise<string> {
  const sessao = await sessaoLocal(EMAIL_MESTRE);
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/guias_sessao?titulo=eq.${encodeURIComponent(titulo)}&select=id`,
    { headers: headersRest(String(sessao.access_token)) },
  );
  const linhas = (await res.json()) as { id: string }[];
  if (!linhas.length) throw new Error(`Guia "${titulo}" não encontrado.`);
  return linhas[0].id;
}

async function restGet(caminho: string): Promise<unknown> {
  const sessao = await sessaoLocal(EMAIL_MESTRE);
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    headers: headersRest(String(sessao.access_token)),
  });
  return res.json();
}

async function restDel(caminho: string): Promise<void> {
  const sessao = await sessaoLocal(EMAIL_MESTRE);
  await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    method: 'DELETE',
    headers: headersRest(String(sessao.access_token)),
  });
}

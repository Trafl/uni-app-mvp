import { expect, test } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';

// Pendência de itens de PC arquivado (F4.5, spec 6.9): o mestre marca a morte
// de um PC com itens, decide "retirar" ou "deixar" e a pendência some. O PC
// de teste é reativado e o item apagado ao final.

const MESTRE = 'pivolluz@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');
const ID_ITEM = 'E2EPEND001';

async function injetarSessao(
  contexto: import('@playwright/test').BrowserContext,
  email: string,
) {
  const sessao = await sessaoLocal(email);
  await contexto.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(sessao)],
  );
}

test('pendência de PC arquivado: mestre decide retirar ou deixar', async ({ browser }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

  const tokenMestre = String((await sessaoLocal(MESTRE)).access_token);
  const headers = headersRest(tokenMestre);

  // PC ativo do jogador e um item nele (via REST, como mestre).
  const respostaPc = await fetch(
    `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(JOGADOR!)}&tipo=eq.PC&ativo=eq.true&select=id,nome`,
    { headers },
  );
  const [pc] = (await respostaPc.json()) as { id: string; nome: string }[];
  test.skip(!pc, 'Jogador de teste sem PC ativo.');

  // Limpa pendências abertas de runs anteriores (decide "deixar" em todas).
  const respostaPend = await fetch(
    `${SUPABASE_URL}/rest/v1/pendencias_mestre?resolvido_em=is.null&select=id`,
    { headers },
  );
  const abertas = (await respostaPend.json()) as { id: string }[];
  for (const pendencia of abertas) {
    await fetch(`${SUPABASE_URL}/rest/v1/rpc/decidir_pendencia_itens`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ p_pendencia: pendencia.id, p_decisao: 'deixar' }),
    });
  }

  const respostaItem = await fetch(`${SUPABASE_URL}/rest/v1/itens`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({
      id: ID_ITEM,
      nome: 'E2E Item Pendência',
      personagem_id: pc.id,
      categoria: 'item',
    }),
  });
  expect(respostaItem.ok, await respostaItem.text()).toBeTruthy();

  try {
    const contexto = await browser.newContext();
    await injetarSessao(contexto, MESTRE);
    const pagina = await contexto.newPage();
    await pagina.goto('/');

    // Marca o PC como morto pela ficha (abre a pendência com 1 item).
    await pagina.getByRole('button', { name: 'Fichas' }).click();
    await pagina.locator('.ficha-item', { hasText: JOGADOR! }).first().click();
    pagina.once('dialog', (dialogo) => void dialogo.accept());
    await pagina.getByRole('button', { name: 'Marcar como morto' }).click();
    await expect(pagina.getByText(/arquivada/).first()).toBeVisible();

    // A pendência aparece com a quantidade de itens e as duas decisões.
    // (o PC de teste já tem itens do mock, então o total não é fixo)
    const pendencia = pagina.locator('.pendencias-mestre li', { hasText: 'Itens de PC arquivado' });
    await expect(pendencia).toContainText(/\d+ itens? na ficha arquivada/);
    // Decide "deixar": os itens ficam na ficha (decisão "retirar" é coberta
    // na suíte SQL — aqui ela esvaziaria os itens do mock para o armazém).
    await pendencia.getByRole('button', { name: 'Deixar com o personagem' }).click();
    await expect(pendencia).toHaveCount(0);

    // O item continua na ficha arquivada, não no armazém.
    await pagina.getByRole('button', { name: 'Armazém', exact: true }).click();
    await expect(pagina.locator('.aba-itens__item', { hasText: 'E2E Item Pendência' })).toHaveCount(0);
    await contexto.close();
  } finally {
    // Reativa o PC do jogador e apaga o item de teste.
    await fetch(`${SUPABASE_URL}/rest/v1/personagens?id=eq.${pc.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ ativo: true }),
    });
    await fetch(`${SUPABASE_URL}/rest/v1/itens?id=eq.${ID_ITEM}`, {
      method: 'DELETE',
      headers,
    });
  }
});

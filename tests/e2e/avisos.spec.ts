import { expect, test } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  SENHA_E2E,
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { irPara } from './navegacao';

// Avisos de transferência (F5.4, spec 6.4): quando o jogador passa um item
// para outro PC, o mestre e os dois jogadores recebem "X mandou algo para
// Y." por canal privado — sem nomear o item e sem ir ao chat.

const MESTRE = 'pivolluz@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');
const DESTINATARIO = 'e2e.destinatario@exemplo.com';
const SUFIXO = Date.now();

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

test('transferência de item avisa mestre e os dois jogadores, sem nomear o item', async ({ browser }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');
  test.setTimeout(180000);

  const tokenMestre = String((await sessaoLocal(MESTRE)).access_token);

  // Destinatário autorizado e com usuário no GoTrue local.
  const autorizacao = await fetch(`${SUPABASE_URL}/rest/v1/usuarios_autorizados`, {
    method: 'POST',
    headers: { ...headersRest(tokenMestre), Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ email: DESTINATARIO, papel: 'jogador' }),
  });
  expect(autorizacao.ok, await autorizacao.text()).toBeTruthy();
  await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: CHAVE_PUBLICA!, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: DESTINATARIO, password: SENHA_E2E }),
  });

  // Limpa restos de execuções abortadas: PCs E2E do destinatário (itens
  // primeiro, pois bloqueiam o delete do PC).
  const restos = (await (
    await fetch(
      `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(DESTINATARIO)}&nome=like.E2E*&select=id`,
      { headers: headersRest(tokenMestre) },
    )
  ).json()) as { id: string }[];
  for (const resto of restos) {
    await fetch(`${SUPABASE_URL}/rest/v1/itens?personagem_id=eq.${resto.id}`, {
      method: 'DELETE',
      headers: headersRest(tokenMestre),
    });
    await fetch(`${SUPABASE_URL}/rest/v1/personagens?id=eq.${resto.id}`, {
      method: 'DELETE',
      headers: headersRest(tokenMestre),
    });
  }

  // Itens de aviso esquecidos na ficha do jogador.
  await fetch(`${SUPABASE_URL}/rest/v1/itens?nome=like.E2E Item Aviso*`, {
    method: 'DELETE',
    headers: headersRest(tokenMestre),
  });

  // PC do destinatário via REST (política: PC próprio ativo).
  const tokenDestino = String((await sessaoLocal(DESTINATARIO)).access_token);
  const pcResposta = await fetch(`${SUPABASE_URL}/rest/v1/personagens`, {
    method: 'POST',
    headers: { ...headersRest(tokenDestino), Prefer: 'return=representation' },
    body: JSON.stringify({
      tipo: 'PC',
      nome: `E2E PC Aviso ${SUFIXO}`,
      dono_email: DESTINATARIO,
      ativo: true,
    }),
  });
  const corpoPc = await pcResposta.text();
  expect(pcResposta.ok, corpoPc).toBeTruthy();

  // PC ativo do jogador e um item semeado pelo mestre.
  const pcsDono = (await (
    await fetch(
      `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(JOGADOR!)}&tipo=eq.PC&ativo=eq.true&select=id`,
      { headers: headersRest(tokenMestre) },
    )
  ).json()) as { id: string }[];
  const pcDonoId = pcsDono[0]?.id;
  expect(pcDonoId, 'PC ativo do jogador não encontrado').toBeTruthy();

  const idItem = `E2EAVI${String(SUFIXO).slice(-4)}`;
  const itemResposta = await fetch(`${SUPABASE_URL}/rest/v1/itens`, {
    method: 'POST',
    headers: { ...headersRest(tokenMestre), Prefer: 'return=representation' },
    body: JSON.stringify({
      id: idItem,
      nome: `E2E Item Aviso ${SUFIXO}`,
      personagem_id: pcDonoId,
      categoria: 'item',
    }),
  });
  expect(itemResposta.ok, await itemResposta.text()).toBeTruthy();

  try {
    // Três páginas abertas antes da transferência: o mestre ouve todos os
    // pares e cada jogador ouve os pares do próprio PC.
    const contextoMestre = await browser.newContext();
    await injetarSessao(contextoMestre, MESTRE);
    const paginaMestre = await contextoMestre.newPage();
    await paginaMestre.goto('/');
    await expect(paginaMestre.getByRole('button', { name: 'Fichas' })).toBeVisible();

    const contextoDestino = await browser.newContext();
    await injetarSessao(contextoDestino, DESTINATARIO);
    const paginaDestino = await contextoDestino.newPage();
    await paginaDestino.goto('/');
    await expect(
      paginaDestino.getByRole('heading', { name: 'Passivos' }),
    ).toBeVisible({ timeout: 15000 });

    const contexto = await browser.newContext();
    await injetarSessao(contexto, JOGADOR!);
    const pagina = await contexto.newPage();
    await pagina.goto('/');
    await irPara(pagina, 'Itens');
    const item = pagina.locator('.aba-itens__item', { hasText: `E2E Item Aviso ${SUFIXO}` });
    await expect(item).toBeVisible();

    // Broadcast não é persistido: garante que os três clientes terminaram
    // de assinar os canais antes da transferência (o mestre assina um canal
    // por par de PCs, o que demora mais).
    await paginaMestre.waitForTimeout(5000);
    await paginaDestino.waitForTimeout(1000);

    // Transferência pela interface — é ela que dispara o aviso.
    await item.getByRole('button', { name: 'Transferir' }).click();
    await item.getByLabel('Destino para transferir').selectOption({
      label: `E2E PC Aviso ${SUFIXO}`,
    });
    await item.getByRole('button', { name: 'Confirmar transferência' }).click();
    await expect(item).toHaveCount(0);

    // Mestre e destinatário recebem "<PC> mandou algo para E2E PC Aviso X."
    // — e o nome do item não aparece no aviso.
    for (const paginaAlvo of [paginaDestino, paginaMestre]) {
      const aviso = paginaAlvo.locator('.aviso-realtime', {
        hasText: `mandou algo para E2E PC Aviso ${SUFIXO}`,
      });
      await expect(aviso).toBeVisible({ timeout: 30000 });
      await expect(aviso).not.toContainText(`E2E Item Aviso ${SUFIXO}`);
    }

    await contexto.close();
    await contextoDestino.close();
    await contextoMestre.close();
  } finally {
    // O item foi para o PC do destinatário: o mestre retira para o armazém
    // e apaga o item e os PCs de teste (itens bloqueiam o delete de PC).
    try {
      const sessaoLimpeza = await sessaoLocal(MESTRE);
      const tokenLimpeza = String(sessaoLimpeza.access_token);
      await fetch(`${SUPABASE_URL}/rest/v1/rpc/retirar_item`, {
        method: 'POST',
        headers: headersRest(tokenLimpeza),
        body: JSON.stringify({ p_item: idItem }),
      });
      await fetch(`${SUPABASE_URL}/rest/v1/itens?id=eq.${idItem}`, {
        method: 'DELETE',
        headers: headersRest(tokenLimpeza),
      });
      await fetch(`${SUPABASE_URL}/rest/v1/personagens?nome=like.E2E PC Aviso*`, {
        method: 'DELETE',
        headers: headersRest(tokenLimpeza),
      });
    } catch {
      // Limpeza best-effort.
    }
  }
});

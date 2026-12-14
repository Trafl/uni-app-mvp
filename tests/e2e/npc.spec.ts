import { expect, test } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';

// Fluxo de NPC (F2.19): o mestre cria e libera partes da ficha; o jogador vê
// só o liberado, já com os blocos novos da spec v1.39. Os NPCs de teste são
// criados e apagados via REST com o token do mestre.

const MESTRE = 'pivolluz@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');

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

test('NPC liberado mostra os blocos novos; NPC não liberado não aparece', async ({ browser }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

  // Semeia os dois NPCs como mestre: um totalmente liberado, um nem o nome.
  const sessaoMestre = await sessaoLocal(MESTRE);
  const tokenMestre = String(sessaoMestre.access_token);
  const corpoNpc = (nome: string, liberado: boolean, atributos: boolean) => ({
    tipo: 'NPC',
    nome,
    liberado_ao_jogador: liberado,
    atributos_liberados_ao_jogador: atributos,
  });
  const criados: { id: string; nome: string }[] = [];
  for (const npc of [
    corpoNpc('E2E NPC Liberado', true, true),
    corpoNpc('E2E NPC Oculto', false, false),
  ]) {
    const resposta = await fetch(`${SUPABASE_URL}/rest/v1/personagens`, {
      method: 'POST',
      headers: { ...headersRest(tokenMestre), Prefer: 'return=representation' },
      body: JSON.stringify(npc),
    });
    if (!resposta.ok) throw new Error(`Falha ao criar NPC: ${await resposta.text()}`);
    criados.push(...((await resposta.json()) as { id: string; nome: string }[]));
  }
  const liberado = criados.find((n) => n.nome === 'E2E NPC Liberado')!;

  // Item de NPC oculto (F4.6): o jogador não vê até o mestre marcar a flag.
  const idItemNpc = `E2EITM${String(Date.now()).slice(-4)}`;
  const itemNpc = await fetch(`${SUPABASE_URL}/rest/v1/itens`, {
    method: 'POST',
    headers: headersRest(tokenMestre),
    body: JSON.stringify({
      id: idItemNpc,
      nome: 'E2E Item do NPC',
      personagem_id: liberado.id,
      ativo: true,
      visivel_ao_jogador: false,
    }),
  });
  expect(itemNpc.ok, await itemNpc.text()).toBeTruthy();

  // Uma maestria visível no NPC liberado, para cobrir o bloco de maestrias.
  const maestria = await fetch(`${SUPABASE_URL}/rest/v1/maestrias_personagem`, {
    method: 'POST',
    headers: headersRest(tokenMestre),
    body: JSON.stringify({
      personagem_id: liberado.id,
      nome: 'Maestria E2E',
      atributo: 'FOR',
      efeito_md: 'Efeito de teste',
      visivel_ao_jogador: true,
    }),
  });
  expect(maestria.ok, await maestria.text()).toBeTruthy();

  try {
    // Jogador: aba NPCs lista só o liberado.
    const contextoJogador = await browser.newContext();
    await injetarSessao(contextoJogador, JOGADOR!);
    const pagina = await contextoJogador.newPage();
    await pagina.goto('/');
    await pagina.getByRole('button', { name: 'NPCs' }).click();

    await expect(pagina.getByRole('button', { name: /E2E NPC Liberado/ })).toBeVisible();
    await expect(pagina.getByRole('button', { name: /E2E NPC Oculto/ })).toHaveCount(0);

    // Nem a busca encontra o NPC não liberado (o RLS filtra na query).
    const busca = pagina.getByLabel('Buscar por nome');
    await busca.fill('E2E NPC Oculto');
    await expect(pagina.getByRole('button', { name: /E2E NPC Oculto/ })).toHaveCount(0);
    await busca.fill('E2E NPC Liberado');
    await expect(pagina.getByRole('button', { name: /E2E NPC Liberado/ })).toBeVisible();
    await busca.fill('');

    // Abre o NPC liberado: recursos, passivos e maestrias aparecem.
    await pagina.getByRole('button', { name: /E2E NPC Liberado/ }).click();
    await expect(pagina.getByRole('heading', { name: 'Recursos' })).toBeVisible();
    await expect(pagina.getByRole('heading', { name: 'Passivos' })).toBeVisible();
    await expect(pagina.getByRole('cell', { name: 'Poder total' })).toBeVisible();
    await expect(pagina.getByRole('heading', { name: 'Maestrias' })).toBeVisible();
    await expect(pagina.getByText('Maestria E2E')).toBeVisible();

    // Item oculto do NPC não aparece (spec 6.7).
    await expect(pagina.getByText('E2E Item do NPC')).toHaveCount(0);

    // Mestre: abre a ficha do NPC, liga "Visível ao jogador" no item.
    const contextoMestre = await browser.newContext();
    await injetarSessao(contextoMestre, MESTRE);
    const paginaMestre = await contextoMestre.newPage();
    await paginaMestre.goto('/');
    await paginaMestre.getByRole('button', { name: 'NPCs' }).click();
    await paginaMestre.getByRole('button', { name: /E2E NPC Liberado/ }).click();
    await paginaMestre.getByRole('button', { name: 'Itens' }).click();
    const itemNaFicha = paginaMestre.locator('.aba-itens__item', { hasText: 'E2E Item do NPC' });
    await expect(itemNaFicha).toBeVisible();
    // O checkbox é controlado: o clique dispara o update e a lista recarrega.
    await itemNaFicha.getByLabel('Visível ao jogador').click();
    await expect(itemNaFicha.getByLabel('Visível ao jogador')).toBeChecked();

    // Jogador recarrega e passa a ver o item na ficha do NPC.
    await pagina.reload();
    await pagina.getByRole('button', { name: 'NPCs' }).click();
    await pagina.getByRole('button', { name: /E2E NPC Liberado/ }).click();
    await expect(pagina.getByText('E2E Item do NPC')).toBeVisible();

    // Mestre desativa o item: ele some para o jogador (só ativos aparecem).
    await itemNaFicha.getByRole('button', { name: 'Desativar' }).click();
    await pagina.reload();
    await pagina.getByRole('button', { name: 'NPCs' }).click();
    await pagina.getByRole('button', { name: /E2E NPC Liberado/ }).click();
    await expect(pagina.getByText('E2E Item do NPC')).toHaveCount(0);

    // Reativa: o item foi para a aba Inativos; volta a aparecer para o jogador.
    await paginaMestre.getByRole('tab', { name: /Inativos/ }).click();
    await itemNaFicha.getByRole('button', { name: 'Ativar' }).click();
    await pagina.reload();
    await pagina.getByRole('button', { name: 'NPCs' }).click();
    await pagina.getByRole('button', { name: /E2E NPC Liberado/ }).click();
    await expect(pagina.getByText('E2E Item do NPC')).toBeVisible();

    await paginaMestre.close();
    await contextoMestre.close();
    await contextoJogador.close();
  } finally {
    // Item antes do NPC: o delete de personagem é bloqueado com itens.
    await fetch(`${SUPABASE_URL}/rest/v1/itens?id=eq.${idItemNpc}`, {
      method: 'DELETE',
      headers: headersRest(tokenMestre),
    });
    // Limpeza: só o mestre apaga NPC; o filtro por nome cobre restos de falhas.
    await fetch(`${SUPABASE_URL}/rest/v1/personagens?nome=like.E2E NPC*`, {
      method: 'DELETE',
      headers: headersRest(tokenMestre),
    });
  }
});

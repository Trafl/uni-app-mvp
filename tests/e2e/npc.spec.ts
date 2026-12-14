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

    await contextoJogador.close();
  } finally {
    // Limpeza: só o mestre apaga NPC; o filtro por nome cobre restos de falhas.
    await fetch(`${SUPABASE_URL}/rest/v1/personagens?nome=like.E2E NPC*`, {
      method: 'DELETE',
      headers: headersRest(tokenMestre),
    });
  }
});

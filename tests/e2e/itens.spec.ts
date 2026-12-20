import { expect, test } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { irPara } from './navegacao';

// Itens (F4.2–F4.4): jogador cria e reivindica na própria ficha; mestre cria
// no armazém, entrega a um PC e retira de volta. Limpeza via REST no fim.

const MESTRE = 'unipolaris@gmail.com';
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

async function apagarItensPorNome(token: string, nome: string) {
  await fetch(`${SUPABASE_URL}/rest/v1/itens?nome=eq.${encodeURIComponent(nome)}`, {
    method: 'DELETE',
    headers: headersRest(token),
  });
}

async function pcAtivoDoJogador(token: string): Promise<{ id: string; nome: string }> {
  const resposta = await fetch(
    `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(JOGADOR!)}&tipo=eq.PC&ativo=eq.true&select=id,nome`,
    { headers: headersRest(token) },
  );
  const lista = (await resposta.json()) as { id: string; nome: string }[];
  return lista[0];
}

test('itens: criar, reivindicar, entregar e retirar', async ({ browser }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

  const tokenMestre = String((await sessaoLocal(MESTRE)).access_token);
  const nomeJogador = `E2E Item Jogador ${Date.now()}`;
  const nomeMestre = `E2E Equipamento Mestre ${Date.now()}`;
  const nomeEntrega = `E2E Para Entrega ${Date.now()}`;
  const nomeLoot = `E2E Para Loot ${Date.now()}`;
  const nomeNpc = `E2E NPC Loot ${Date.now()}`;
  let idArmazem = '';
  let idNpc = '';

  try {
    const pc = await pcAtivoDoJogador(tokenMestre);

    // NPC de destino para simular loot (o jogador não vê o item na ficha).
    const respostaNpc = await fetch(`${SUPABASE_URL}/rest/v1/personagens`, {
      method: 'POST',
      headers: { ...headersRest(tokenMestre), Prefer: 'return=representation' },
      body: JSON.stringify({ tipo: 'NPC', nome: nomeNpc, liberado_ao_jogador: true }),
    });
    if (!respostaNpc.ok) throw new Error(`Falha ao criar NPC: ${await respostaNpc.text()}`);
    idNpc = ((await respostaNpc.json()) as { id: string }[])[0].id;

    // Mestre: aba Armazém — cria dois itens e entrega um ao PC do jogador.
    const contextoMestre = await browser.newContext();
    await injetarSessao(contextoMestre, MESTRE);
    const paginaMestre = await contextoMestre.newPage();
    await paginaMestre.goto('/');
    await irPara(paginaMestre, 'Armazém');

    const formMestre = paginaMestre.locator('.form-item');
    await expect(formMestre).toBeVisible();
    await formMestre.locator('input').first().fill(nomeMestre);
    await formMestre.locator('select').first().selectOption('equipamento');
    await formMestre.locator('select').nth(1).selectOption('D6');
    await formMestre.getByRole('button', { name: 'Criar no armazém' }).click();
    const itemMestre = paginaMestre.locator('.aba-itens__item', { hasText: nomeMestre });
    await expect(itemMestre).toBeVisible();
    idArmazem = (await itemMestre.locator('.item-id').innerText()).trim();
    expect(idArmazem).toMatch(/^[A-Za-z0-9]{10}$/);
    await expect(itemMestre).toContainText('Dado: D6');

    // Segundo item, entregue direto ao PC do jogador (spec 6.7).
    await formMestre.locator('input').first().fill(nomeEntrega);
    await formMestre.getByRole('button', { name: 'Criar no armazém' }).click();
    const itemEntrega = paginaMestre.locator('.aba-itens__item', { hasText: nomeEntrega });
    await expect(itemEntrega).toBeVisible();
    await itemEntrega.getByRole('button', { name: 'Entregar' }).click();
    await itemEntrega.getByLabel(/Destino para entrega/).selectOption(pc.id);
    await itemEntrega.getByRole('button', { name: 'Confirmar entrega' }).click();
    await expect(paginaMestre.locator('.aba-itens__item', { hasText: nomeEntrega })).toHaveCount(0);

    // Terceiro item: entregue ao NPC (loot). Sai do armazém e fica com ele.
    await formMestre.locator('input').first().fill(nomeLoot);
    await formMestre.getByRole('button', { name: 'Criar no armazém' }).click();
    const itemLoot = paginaMestre.locator('.aba-itens__item', { hasText: nomeLoot });
    await expect(itemLoot).toBeVisible();
    await itemLoot.getByRole('button', { name: 'Entregar' }).click();
    await itemLoot.getByLabel(/Destino para entrega/).selectOption(idNpc);
    await itemLoot.getByRole('button', { name: 'Confirmar entrega' }).click();
    await expect(paginaMestre.locator('.aba-itens__item', { hasText: nomeLoot })).toHaveCount(0);
    await contextoMestre.close();

    // Jogador: cria item na própria ficha e reivindica o do armazém pelo ID.
    const contextoJogador = await browser.newContext();
    await injetarSessao(contextoJogador, JOGADOR!);
    const pagina = await contextoJogador.newPage();
    await pagina.goto('/');
    await irPara(pagina, 'Itens');

    const form = pagina.locator('.form-item');
    await expect(form).toBeVisible();
    await form.locator('input').first().fill(nomeJogador);
    await form.getByRole('button', { name: 'Criar item' }).click();
    await expect(pagina.locator('.aba-itens__item', { hasText: nomeJogador })).toBeVisible();

    const campoId = pagina.getByLabel('ID do item para reivindicar');
    await campoId.fill(idArmazem);
    await pagina.getByRole('button', { name: 'Reivindicar' }).click();
    const itemReivindicado = pagina.locator('.aba-itens__item', { hasText: nomeMestre });
    await expect(itemReivindicado).toBeVisible();
    await expect(itemReivindicado).toContainText('D6');

    // O item entregue pelo mestre aparece na ficha do jogador.
    await expect(pagina.locator('.aba-itens__item', { hasText: nomeEntrega })).toBeVisible();
    await contextoJogador.close();

    // Mestre: retira o item entregue de volta ao armazém pela ficha do PC
    // (o nome do PC se repete entre fixtures; o e-mail do dono é único).
    const contextoMestre2 = await browser.newContext();
    await injetarSessao(contextoMestre2, MESTRE);
    const paginaMestre2 = await contextoMestre2.newPage();
    await paginaMestre2.goto('/');
    await paginaMestre2.getByRole('button', { name: 'Fichas' }).click();
    // A lista de ativas vem primeiro no DOM; a de arquivadas pode ter PCs
    // com o mesmo nome, então fica só a primeira correspondência.
    await paginaMestre2
      .locator('.ficha-item', { hasText: JOGADOR! })
      .first()
      .click();
    // Sub-aba da ficha: é uma aba (role=tab); getByLabel não enxerga o texto.
    await paginaMestre2.getByRole('tab', { name: 'Itens', exact: true }).click();
    // O item aparece também em Equipamentos (painel de cima, só leitura): o
    // mestre retira pelo painel Itens.
    const itemNaFicha = paginaMestre2
      .locator('[data-painel-id="itens"] .aba-itens__item', { hasText: nomeEntrega });
    await expect(itemNaFicha).toBeVisible();
    await itemNaFicha.getByRole('button', { name: 'Retirar' }).click();
    await expect(paginaMestre2.locator('.aba-itens__item', { hasText: nomeEntrega })).toHaveCount(0);
    await contextoMestre2.close();
  } finally {
    await apagarItensPorNome(tokenMestre, nomeJogador);
    await apagarItensPorNome(tokenMestre, nomeMestre);
    await apagarItensPorNome(tokenMestre, nomeEntrega);
    await apagarItensPorNome(tokenMestre, nomeLoot);
    if (idNpc) {
      await fetch(`${SUPABASE_URL}/rest/v1/personagens?id=eq.${idNpc}`, {
        method: 'DELETE',
        headers: headersRest(tokenMestre),
      });
    }
  }
});

// F4.9: abas Ativos/Inativos, busca por nome e paginação de 20 na aba Itens.
test('itens: abas, busca e paginação', async ({ browser }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

  const tokenJogador = String((await sessaoLocal(JOGADOR!)).access_token);
  const pc = await pcAtivoDoJogador(tokenJogador);
  const PREFIXO = 'E2E Pagina';

  // Semeia 25 itens no PC do jogador direto pela API (mais rápido que a UI).
  const itens = Array.from({ length: 25 }, (_, i) => ({
    id: `E2EPG${String(i + 1).padStart(5, '0')}`,
    nome: `${PREFIXO} ${String(i + 1).padStart(2, '0')}`,
    personagem_id: pc.id,
    categoria: 'item',
  }));
  const semear = await fetch(`${SUPABASE_URL}/rest/v1/itens`, {
    method: 'POST',
    headers: { ...headersRest(tokenJogador), Prefer: 'return=minimal' },
    body: JSON.stringify(itens),
  });
  expect(semear.ok, await semear.text()).toBeTruthy();

  try {
    const contexto = await browser.newContext();
    await injetarSessao(contexto, JOGADOR!);
    const pagina = await contexto.newPage();
    await pagina.goto('/');
    await irPara(pagina, 'Itens');

    // Abas Ativos/Inativos com contagem; 25 itens = 2 páginas.
    await expect(pagina.getByRole('tab', { name: /Ativos/ })).toBeVisible();
    await expect(pagina.getByRole('tab', { name: /Inativos/ })).toBeVisible();
    await expect(pagina.getByText('Página 1 de 2')).toBeVisible();

    // O item 25 está na segunda página; a busca o encontra direto.
    await pagina.getByLabel('Buscar por nome').fill(`${PREFIXO} 25`);
    await expect(pagina.locator('.aba-itens__item', { hasText: `${PREFIXO} 25` })).toBeVisible();
    await expect(pagina.getByText('Página 1 de 2')).toHaveCount(0);

    // Limpa a busca e navega para a segunda página.
    await pagina.getByLabel('Buscar por nome').fill('');
    await pagina.getByRole('button', { name: 'Próxima' }).click();
    await expect(pagina.getByText('Página 2 de 2')).toBeVisible();
    await expect(pagina.locator('.aba-itens__item', { hasText: `${PREFIXO} 25` })).toBeVisible();

    // UI.7: Ativos/Inativos são abas de verdade (setas trocam) e o vazio usa o
    // estado com ícone pixel. A lista pode aparecer mais de uma vez: ids únicos.
    const ativos = pagina.getByRole('tab', { name: /^Ativos/ });
    await ativos.focus();
    await pagina.keyboard.press('ArrowRight');
    const inativos = pagina.getByRole('tab', { name: /^Inativos/ });
    await expect(inativos).toBeFocused();
    await expect(inativos).toHaveAttribute('aria-selected', 'true');
    await pagina.getByLabel('Buscar por nome').fill('nada com este nome');
    await expect(pagina.getByRole('status').filter({ hasText: 'Nenhum resultado encontrado.' })).toBeVisible();
    const idsRepetidos = await pagina.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
      return ids.filter((id, i) => ids.indexOf(id) !== i);
    });
    expect(idsRepetidos).toEqual([]);

    await contexto.close();
  } finally {
    await fetch(`${SUPABASE_URL}/rest/v1/itens?nome=like.${encodeURIComponent(PREFIXO)}*`, {
      method: 'DELETE',
      headers: headersRest(tokenJogador),
    });
  }
});

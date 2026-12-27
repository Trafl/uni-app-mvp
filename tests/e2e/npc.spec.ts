import { expect, test } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  enviarImagemTeste,
  envLocal,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { irPara } from './navegacao';

// Fluxo de NPC (F2.19): o mestre cria e libera partes da ficha; o jogador vê
// só o liberado, já com os blocos novos da spec v1.39. Os NPCs de teste são
// criados e apagados via REST com o token do mestre.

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
  const sufixo = Date.now().toString(36);
  const nomeLiberado = `E2E NPC Liberado ${sufixo}`;
  const nomeOculto = `E2E NPC Oculto ${sufixo}`;
  const criados: { id: string; nome: string }[] = [];
  for (const npc of [
    corpoNpc(nomeLiberado, true, true),
    corpoNpc(nomeOculto, false, false),
  ]) {
    const resposta = await fetch(`${SUPABASE_URL}/rest/v1/personagens?select=id,nome`, {
      method: 'POST',
      headers: { ...headersRest(tokenMestre), Prefer: 'return=representation' },
      body: JSON.stringify(npc),
    });
    if (!resposta.ok) throw new Error(`Falha ao criar NPC: ${await resposta.text()}`);
    criados.push(...((await resposta.json()) as { id: string; nome: string }[]));
  }
  const liberado = criados.find((n) => n.nome === nomeLiberado)!;

  // Raça (F17.4): segue os atributos liberados.
  const raca = await fetch(`${SUPABASE_URL}/rest/v1/ficha_sistema?personagem_id=eq.${liberado.id}`, {
    method: 'PATCH',
    headers: headersRest(tokenMestre),
    body: JSON.stringify({ raca: 'Espírito da noite' }),
  });
  expect(raca.ok, await raca.text()).toBeTruthy();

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

  // F4.8: imagem real enviada pela Edge Function (único caminho de upload).
  const midiaId = await enviarImagemTeste(tokenMestre, 'E2E Ícone Item', 'e2e-icone');

  try {
    // Jogador: Personagens (menu Mais) > NPCs lista só o liberado.
    const contextoJogador = await browser.newContext();
    await injetarSessao(contextoJogador, JOGADOR!);
    const pagina = await contextoJogador.newPage();
    await pagina.goto('/');
    await irPara(pagina, 'Personagens');
    await pagina.getByRole('tab', { name: 'NPCs' }).click();

    await expect(pagina.getByRole('button', { name: new RegExp(nomeLiberado) })).toBeVisible();
    await expect(pagina.getByRole('button', { name: new RegExp(nomeOculto) })).toHaveCount(0);

    // Nem a busca encontra o NPC não liberado (o RLS filtra na query).
    const busca = pagina.getByLabel('Buscar por nome');
    await busca.fill(nomeOculto);
    await expect(pagina.getByRole('button', { name: new RegExp(nomeOculto) })).toHaveCount(0);
    await busca.fill(nomeLiberado);
    await expect(pagina.getByRole('button', { name: new RegExp(nomeLiberado) })).toBeVisible();
    await busca.fill('');

    // Abre o NPC liberado: recursos, passivos e maestrias aparecem.
    await pagina.getByRole('button', { name: new RegExp(nomeLiberado) }).click();
    await expect(pagina.getByRole('heading', { name: 'Recursos' })).toBeVisible();
    await expect(pagina.getByText('Espírito da noite', { exact: true })).toBeVisible();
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
    await paginaMestre.getByRole('tab', { name: 'NPCs' }).click();
    await paginaMestre.getByRole('button', { name: new RegExp(nomeLiberado) }).click();
    // Sub-aba Itens da ficha (o mestre não tem destino "Itens" na navegação).
    await paginaMestre.getByRole('tab', { name: 'Itens', exact: true }).click();
    const itemNaFicha = paginaMestre.locator('.aba-itens__item', { hasText: 'E2E Item do NPC' });
    await expect(itemNaFicha).toBeVisible();

    // F4.8: mestre escolhe a imagem do item na biblioteca. O item ainda está
    // oculto, então o jogador não pode nem ler a mídia.
    const tokenJogador = String((await sessaoLocal(JOGADOR!)).access_token);
    await itemNaFicha.getByRole('button', { name: /^Ações de / }).click();
    await paginaMestre.getByRole('menuitem', { name: 'Escolher da biblioteca' }).click();
    await paginaMestre.getByLabel('Buscar por nome ou etiqueta').fill('E2E Ícone Item');
    await paginaMestre
      .locator('.seletor-imagens__cartao', { hasText: 'E2E Ícone Item' })
      .getByRole('button', { name: 'Selecionar imagem' })
      .click();
    await expect(itemNaFicha.locator('img.item-imagem')).toBeVisible();
    const refs = await fetch(
      `${SUPABASE_URL}/rest/v1/midia_referencias?origem_tipo=eq.item&origem_id=eq.${idItemNpc}`,
      { headers: headersRest(tokenMestre) },
    );
    expect(((await refs.json()) as { midia_id: string }[]).map((r) => r.midia_id)).toContain(midiaId);
    const midiaOculta = await fetch(`${SUPABASE_URL}/rest/v1/midias?id=eq.${midiaId}`, {
      headers: headersRest(tokenJogador),
    });
    expect(((await midiaOculta.json()) as unknown[]).length).toBe(0);

    // O checkbox é controlado: o clique dispara o update e a lista recarrega.
    await itemNaFicha.getByLabel('Visível ao jogador').click();
    await expect(itemNaFicha.getByLabel('Visível ao jogador')).toBeChecked();

    // Jogador recarrega e passa a ver o item — e a imagem dele — na ficha.
    await pagina.reload();
    await irPara(pagina, 'Personagens');
    await pagina.getByRole('tab', { name: 'NPCs' }).click();
    await pagina.getByRole('button', { name: new RegExp(nomeLiberado) }).click();
    await expect(pagina.getByText('E2E Item do NPC')).toBeVisible();
    await expect(pagina.locator('img.item-imagem')).toBeVisible();
    const midiaVisivel = await fetch(`${SUPABASE_URL}/rest/v1/midias?id=eq.${midiaId}`, {
      headers: headersRest(tokenJogador),
    });
    expect(((await midiaVisivel.json()) as unknown[]).length).toBe(1);

    // Mestre desativa o item: ele some para o jogador (só ativos aparecem).
    await itemNaFicha.getByRole('button', { name: 'Desativar' }).click();
    await pagina.reload();
    await irPara(pagina, 'Personagens');
    await pagina.getByRole('tab', { name: 'NPCs' }).click();
    await pagina.getByRole('button', { name: new RegExp(nomeLiberado) }).click();
    await expect(pagina.getByText('E2E Item do NPC')).toHaveCount(0);

    // Reativa: o item foi para a aba Inativos; volta a aparecer para o jogador.
    await paginaMestre.getByRole('tab', { name: /Inativos/ }).click();
    await itemNaFicha.getByRole('button', { name: 'Ativar' }).click();
    await pagina.reload();
    await irPara(pagina, 'Personagens');
    await pagina.getByRole('tab', { name: 'NPCs' }).click();
    await pagina.getByRole('button', { name: new RegExp(nomeLiberado) }).click();
    await expect(pagina.getByText('E2E Item do NPC')).toBeVisible();

    await paginaMestre.close();
    await contextoMestre.close();
    await contextoJogador.close();
  } finally {
    await limparNpcsE2E(tokenMestre);
    // Mídia e arquivos do item semeado (a FK itens.midia_id apontaria).
    const midiaLinha = await fetch(
      `${SUPABASE_URL}/rest/v1/midias?nome=eq.E2E Ícone Item&select=id,bucket_id,caminho_storage,caminho_miniatura`,
      { headers: headersRest(tokenMestre) },
    );
    const midias = (await midiaLinha.json()) as {
      id: string;
      bucket_id: string;
      caminho_storage: string;
      caminho_miniatura: string | null;
    }[];
    for (const midia of midias) {
      await fetch(`${SUPABASE_URL}/rest/v1/midias?id=eq.${midia.id}`, {
        method: 'DELETE',
        headers: headersRest(tokenMestre),
      });
      for (const caminho of [midia.caminho_storage, midia.caminho_miniatura].filter(Boolean)) {
        await fetch(`${SUPABASE_URL}/storage/v1/object/${midia.bucket_id}/${caminho}`, {
          method: 'DELETE',
          headers: headersRest(tokenMestre),
        });
      }
    }
  }
});

// Apaga todos os NPCs "E2E NPC Liberado/Oculto <sufixo>" — inclusive sobras
// de runs abortadas, que entupiam a lista paginada do jogador. Várias tabelas
// referenciam personagens sem cascade, então limpa dependentes em voltas.
async function limparNpcsE2E(tokenMestre: string) {
  const headers = headersRest(tokenMestre);
  const dependentes = [
    'itens',
    'maestrias_personagem',
    'pericias_personagem',
    'caminhos_personagem',
    'bonus_ficha',
    'ficha_sistema',
    'atributos_personagem',
    'campos_cabecalho',
    'conhecimentos',
    'fichas_versoes',
    'imagens_personagem',
    'liberacoes_lore',
    'notas_mestre',
    'pendencias_mestre',
    'textos_personagem',
    'liberacoes_pc',
    'secoes',
  ];
  for (let volta = 0; volta < 6; volta++) {
    const lista = await fetch(
      `${SUPABASE_URL}/rest/v1/personagens?or=(nome.like.E2E%20NPC%20Liberado%20*,nome.like.E2E%20NPC%20Oculto%20*)&select=id`,
      { headers },
    );
    const ids = ((await lista.json()) as { id: string }[]).map((n) => n.id);
    if (ids.length === 0) return;
    const filtroIn = `in.(${ids.join(',')})`;
    for (const tabela of dependentes) {
      await fetch(`${SUPABASE_URL}/rest/v1/${tabela}?personagem_id=${filtroIn}`, {
        method: 'DELETE',
        headers,
      }).catch(() => undefined);
    }
    // relacoes aponta para o NPC como personagem_id ou alvo_id.
    await fetch(
      `${SUPABASE_URL}/rest/v1/relacoes?or=(personagem_id.in.(${ids.join(',')}),alvo_id.in.(${ids.join(',')}))`,
      { method: 'DELETE', headers },
    ).catch(() => undefined);
    const apagou = await fetch(
      `${SUPABASE_URL}/rest/v1/personagens?id=in.(${ids.join(',')})`,
      { method: 'DELETE', headers },
    );
    if (!apagou.ok) return; // FK restante: próxima volta tenta de novo
    if (volta === 5) return;
  }
}

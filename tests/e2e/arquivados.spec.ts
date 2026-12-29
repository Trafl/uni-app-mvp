import { expect, test, type Page } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  apagarPersonagens,
  chaveSessao,
  envLocal,
  garantirPcAtivo,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { irPara } from './navegacao';

// F17.1: arquivado e morto são o mesmo estado. O mestre marca a morte já
// decidindo os itens, desarquiva e apaga; o jogador vê os mortos só em
// "Arquivados", com a caveira. Tudo com PCs próprios do teste.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');
const DONOS = ['e2e.arq1@exemplo.com', 'e2e.arq2@exemplo.com', 'e2e.arq3@exemplo.com'];
const PREFIXO = 'E2E Arq';

type Headers = Record<string, string>;

test.use({ viewport: { width: 390, height: 844 } });
test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

async function entrar(page: Page, email: string) {
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(await sessaoLocal(email))],
  );
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Mais opções' }).first()).toBeVisible();
}

async function criar(headers: Headers, tabela: string, corpo: object): Promise<{ id: string }> {
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${tabela}`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'return=representation' },
    body: JSON.stringify(corpo),
  });
  const texto = await resposta.text();
  expect(resposta.ok, texto).toBeTruthy();
  return (JSON.parse(texto) as { id: string }[])[0];
}

const criarPc = (headers: Headers, nome: string, dono: string, ativo = true) =>
  criar(headers, 'personagens?select=id,nome', { tipo: 'PC', nome, dono_email: dono, ativo });

let contadorItens = 0;
const criarItem = (headers: Headers, nome: string, personagemId: string) =>
  criar(headers, 'itens', {
    id: `${Date.now().toString(36).slice(-7).toUpperCase()}${String(++contadorItens).padStart(3, '0')}`,
    nome,
    personagem_id: personagemId,
    categoria: 'item',
  });

async function donoDoItem(headers: Headers, id: string): Promise<string | null> {
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/itens?id=eq.${id}&select=personagem_id`, { headers });
  return ((await resposta.json()) as { personagem_id: string | null }[])[0].personagem_id;
}

async function limpar(headers: Headers) {
  await fetch(`${SUPABASE_URL}/rest/v1/itens?nome=like.${PREFIXO}*`, { method: 'DELETE', headers });
  await apagarPersonagens(`nome=like.${PREFIXO}*`, headers);
}

async function preparar(): Promise<Headers> {
  const headers = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar(headers);
  const autorizacao = await fetch(`${SUPABASE_URL}/rest/v1/usuarios_autorizados`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify(DONOS.map((email) => ({ email, papel: 'jogador' }))),
  });
  expect(autorizacao.ok, await autorizacao.text()).toBeTruthy();
  return headers;
}

test('mestre: marca a morte com cada resposta dos itens, desarquiva e apaga', async ({ page }) => {
  const headers = await preparar();
  const s = Date.now().toString(36);
  const [comItens, deixa, semItens] = [`${PREFIXO} Devolve ${s}`, `${PREFIXO} Deixa ${s}`, `${PREFIXO} Leve ${s}`];

  try {
    const pcDevolve = await criarPc(headers, comItens, DONOS[0]);
    const pcDeixa = await criarPc(headers, deixa, DONOS[1]);
    await criarPc(headers, semItens, DONOS[2]);
    const espada = await criarItem(headers, `${PREFIXO} Espada`, pcDevolve.id);
    const corda = await criarItem(headers, `${PREFIXO} Corda`, pcDevolve.id);
    const anel = await criarItem(headers, `${PREFIXO} Anel`, pcDeixa.id);

    await entrar(page, MESTRE);
    await irPara(page, 'Fichas');
    const busca = page.getByLabel('Buscar por nome');
    const linha = (nome: string) => page.locator('.lista-paginada__item', { hasText: nome });
    const aba = (nome: string) => page.getByRole('tab', { name: nome, exact: true });
    const aviso = page.locator('.aba-fichas__aviso--feito');
    const abrirMorte = async (nome: string) => {
      await linha(nome).getByRole('button', { name: nome }).click();
      await page.getByRole('button', { name: 'Marcar como morto' }).click();
      const dialogo = page.getByRole('dialog', { name: `Marcar ${nome} como morto?` });
      await expect(dialogo.getByRole('button', { name: 'Cancelar' })).toBeFocused();
      return dialogo;
    };

    // Uma busca só na tela, e ela continua ao trocar de aba.
    await expect(busca).toHaveCount(1);
    await busca.fill(s);
    await expect(linha(PREFIXO)).toHaveCount(3);

    // 1. Devolver os itens ao armazém. Cancelar antes não muda nada.
    let dialogo = await abrirMorte(comItens);
    await expect(dialogo).toContainText('tem 2 itens. O que fazer com eles?');
    await dialogo.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialogo).toHaveCount(0);
    await page.getByRole('button', { name: 'Marcar como morto' }).click();
    await dialogo.getByRole('button', { name: 'Marcar como morto e devolver os itens ao armazém' }).click();
    await expect(aviso).toContainText('Os 2 itens voltaram ao armazém.');
    await expect(aviso).toBeFocused();
    await expect(linha(comItens)).toHaveCount(0);
    expect(await donoDoItem(headers, espada.id)).toBeNull();
    expect(await donoDoItem(headers, corda.id)).toBeNull();

    // 2. Deixar os itens na ficha.
    dialogo = await abrirMorte(deixa);
    await expect(dialogo).toContainText('tem 1 item. O que fazer com ele?');
    await dialogo.getByRole('button', { name: 'Marcar como morto e deixar os itens na ficha' }).click();
    await expect(aviso).toContainText('O item ficou na ficha.');
    expect(await donoDoItem(headers, anel.id)).toBe(pcDeixa.id);

    // 3. Sem itens, não pergunta nada.
    dialogo = await abrirMorte(semItens);
    await expect(dialogo.getByRole('button')).toHaveText(['Marcar como morto', 'Cancelar']);
    await dialogo.getByRole('button', { name: 'Marcar como morto' }).click();
    await expect(aviso).toContainText(`A ficha de ${semItens} foi para as Arquivadas`);
    // Nada ficou para decidir depois.
    await expect(page.locator('.pendencias-mestre li', { hasText: s })).toHaveCount(0);

    // As ativas dizem quantas há do outro lado; lá, todas têm a caveira.
    await expect(page.getByText('Nada nas ativas. Há 3 nas arquivadas.')).toBeVisible();
    await aba('Arquivadas').click();
    await expect(busca).toHaveValue(s);
    await expect(linha(PREFIXO).locator('.selo-morto')).toHaveText(['Morto', 'Morto', 'Morto']);
    await expect(linha(PREFIXO).locator('.brasao-ameaca')).toHaveCount(0);
    await expect(linha(deixa)).toContainText('1 item na ficha');
    await expect(linha(comItens)).toContainText('Sem itens na ficha');

    // A ficha do morto: marca no cabeçalho e as mesmas ações da linha.
    await linha(deixa).getByRole('button', { name: deixa }).first().click();
    await expect(page.locator('.cabecalho-ficha .selo-morto')).toHaveText('Morto');
    const arquivo = page.getByRole('region', { name: 'Ficha arquivada' });
    await expect(arquivo).toContainText('1 item na ficha');
    await expect(arquivo.getByRole('button')).toHaveText(['Desarquivar', 'Apagar']);
    await page.getByRole('button', { name: 'Voltar para a lista' }).click();
    await expect(aba('Arquivadas')).toHaveAttribute('aria-selected', 'true');
    await expect(busca).toHaveValue(s);

    // Desarquivar com outro PC ativo: explica e não oferece confirmar.
    const novo = `${PREFIXO} Novo ${s}`;
    const pcNovo = await criarPc(headers, novo, DONOS[0]);
    await page.reload();
    await irPara(page, 'Fichas');
    await aba('Arquivadas').click();
    await busca.fill(s);
    await page.getByRole('button', { name: `Desarquivar ${comItens}` }).click();
    const recusa = page.getByRole('dialog', { name: `Não dá para desarquivar ${comItens}` });
    await expect(recusa).toContainText(`${DONOS[0]} já tem um PC ativo: ${novo}.`);
    await expect(recusa.getByRole('button')).toHaveText(['Entendi']);
    await recusa.getByRole('button', { name: 'Entendi' }).click();
    await apagarPersonagens(`id=eq.${pcNovo.id}`, headers);

    // Desarquivar: volta às ativas, sem a marca.
    await page.getByRole('button', { name: `Desarquivar ${deixa}` }).click();
    const desarquivar = page.getByRole('dialog', { name: `Desarquivar ${deixa}?` });
    await expect(desarquivar).toContainText('não retornam sozinhos');
    await desarquivar.getByRole('button', { name: 'Desarquivar' }).click();
    await expect(aviso).toHaveText(`${deixa} voltou para as fichas ativas.`);
    await expect(linha(deixa)).toHaveCount(0);
    await aba('Ativas').click();
    await expect(linha(deixa)).toBeVisible();
    await expect(linha(deixa).locator('.selo-morto')).toHaveCount(0);

    // Apagar pede o nome; o item que ficou na ficha volta ao armazém.
    dialogo = await abrirMorte(deixa);
    await dialogo.getByRole('button', { name: 'Marcar como morto e deixar os itens na ficha' }).click();
    await expect(aviso).toContainText('O item ficou na ficha.');
    await aba('Arquivadas').click();
    await page.getByRole('button', { name: `Apagar ${deixa}` }).click();
    const apagar = page.getByRole('dialog', { name: `Apagar ${deixa} de vez?` });
    const deVez = apagar.getByRole('button', { name: 'Apagar de vez' });
    await expect(apagar).toContainText('O item da ficha volta ao armazém.');
    await expect(deVez).toHaveAttribute('aria-disabled', 'true');
    // aria-disabled: o Playwright esperaria habilitar; o toque de verdade explica o que falta.
    await deVez.click({ force: true });
    await expect(apagar.getByRole('alert')).toHaveText(`O nome não confere. Digite ${deixa}.`);
    await expect(apagar.getByRole('textbox')).toBeFocused();
    await apagar.getByRole('textbox').fill(`  ${deixa.toUpperCase().replace(/ /g, '  ')} `);
    await expect(apagar.getByRole('alert')).toHaveCount(0);
    await deVez.click();
    await expect(aviso).toHaveText(`A ficha de ${deixa} foi apagada. O item voltou ao armazém.`);
    await expect(linha(deixa)).toHaveCount(0);
    await aba('Ativas').click();
    await expect(linha(deixa)).toHaveCount(0);
    expect(await donoDoItem(headers, anel.id)).toBeNull();

    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sobra).toBeLessThanOrEqual(0);
  } finally {
    await limpar(headers);
  }
});

test('jogador: os mortos ficam só em Arquivados, com a caveira, até o mestre desarquivar', async ({ page }) => {
  await garantirPcAtivo(JOGADOR!, 'PC de teste E2E');
  const headers = await preparar();
  const s = Date.now().toString(36);
  const [vivo, morto, meu] = [`${PREFIXO} Vivo ${s}`, `${PREFIXO} Morto ${s}`, `${PREFIXO} Meu ${s}`];

  try {
    await criarPc(headers, vivo, DONOS[0]);
    const pcMorto = await criarPc(headers, morto, DONOS[1], false);
    await criarPc(headers, meu, JOGADOR!, false);

    await entrar(page, JOGADOR!);
    await irPara(page, 'Personagens');
    const busca = page.getByLabel('Buscar por nome');
    const linhas = page.locator('.ficha-item', { hasText: s });
    const aba = (nome: string) => page.getByRole('tab', { name: nome, exact: true });

    await busca.fill(s);
    await expect(linhas).toHaveCount(1);
    await expect(linhas).toContainText(vivo);
    await expect(linhas.locator('.selo-morto')).toHaveCount(0);

    await aba('Arquivados').click();
    await busca.fill(s);
    await expect(linhas).toHaveCount(2);
    await expect(linhas.locator('.selo-morto')).toHaveText(['Morto', 'Morto']);
    await expect(linhas.filter({ hasText: 'Seu personagem' })).toHaveCount(1);
    await expect(linhas.filter({ hasText: 'Seu personagem' })).toContainText(meu);

    // A ficha antiga: marca no cabeçalho e nada para alterar.
    await linhas.filter({ hasText: meu }).click();
    await expect(page.locator('.cabecalho-ficha .selo-morto')).toHaveText('Morto');
    await expect(page.getByText('Este era o seu personagem.')).toBeVisible();
    await expect(page.getByLabel('Ajuste rápido de recursos')).toHaveCount(0);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sobra).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Voltar para Personagens' }).click();

    // Desarquivado pelo mestre, volta para Jogadores, sem a marca.
    const volta = await fetch(`${SUPABASE_URL}/rest/v1/rpc/desarquivar_pc`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ p_personagem: pcMorto.id }),
    });
    expect(volta.ok, await volta.text()).toBeTruthy();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Mais opções' }).first()).toBeVisible();
    await irPara(page, 'Personagens');
    await busca.fill(morto);
    await expect(linhas).toHaveCount(1);
    await expect(linhas.locator('.selo-morto')).toHaveCount(0);
    await aba('Arquivados').click();
    await busca.fill(morto);
    await expect(linhas).toHaveCount(0);
  } finally {
    await limpar(headers);
  }
});

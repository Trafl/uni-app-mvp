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

// F17.8: a busca, a página e o filtro das listas de personagens continuam ao
// abrir uma ficha e voltar; "Relacionar com" acha um personagem digitando; a
// aba Contas mostra quem está cadastrado. Tudo com personagens do próprio teste.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');
const DONO = 'e2e.busca@exemplo.com';
const PREFIXO = 'E2E Busca';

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

const limpar = (headers: Headers) => apagarPersonagens(`nome=like.${PREFIXO}*`, headers);

async function preparar(): Promise<Headers> {
  const headers = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar(headers);
  const autorizacao = await fetch(`${SUPABASE_URL}/rest/v1/usuarios_autorizados`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ email: DONO, papel: 'jogador' }),
  });
  expect(autorizacao.ok, await autorizacao.text()).toBeTruthy();
  return headers;
}

async function semear(headers: Headers, tabela: string, linhas: object[]): Promise<{ id: string; nome: string }[]> {
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${tabela}`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'return=representation' },
    body: JSON.stringify(linhas),
  });
  const texto = await resposta.text();
  expect(resposta.ok, texto).toBeTruthy();
  return JSON.parse(texto) as { id: string; nome: string }[];
}

const nomes = (quantos: number, sufixo: string) =>
  Array.from({ length: quantos }, (_, i) => `${PREFIXO} ${sufixo} ${String(i + 1).padStart(2, '0')}`);

const semSobra = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

test('mestre: busca, página e filtro continuam ao abrir uma ficha e voltar', async ({ page }) => {
  const headers = await preparar();
  const s = Date.now().toString(36);
  const lista = nomes(24, s);
  const busca = page.getByLabel('Buscar por nome');
  const contagem = page.locator('.lista-paginada__contagem');
  const voltar = page.getByRole('button', { name: 'Voltar para a lista' });

  try {
    // Os três últimos não liberados: a página 2 dos liberados tem só o 21.
    await semear(headers, 'personagens?select=id,nome', lista.map((nome, i) => ({ tipo: 'NPC', nome, liberado_ao_jogador: i < 21 })));
    await entrar(page, MESTRE);
    await page.getByRole('tab', { name: 'NPCs', exact: true }).click();
    await expect(contagem).toHaveText(/^\d+ NPCs$/);
    const total = Number((await contagem.innerText()).split(' ')[0]);

    await busca.fill(s);
    await expect(contagem).toHaveText(`24 de ${total}`);
    await page.getByRole('button', { name: 'Próxima' }).click();
    await expect(page.getByText('Página 2 de 2')).toBeVisible();
    await semSobra(page);

    await page.getByRole('button', { name: new RegExp(lista[22]) }).click();
    await expect(page.locator('.cabecalho-ficha').getByRole('heading', { name: lista[22] })).toBeVisible();
    await voltar.click();
    await expect(busca).toHaveValue(s);
    await expect(page.getByText('Página 2 de 2')).toBeVisible();
    await expect(page.getByRole('button', { name: new RegExp(lista[22]) })).toBeVisible();

    // O filtro vale junto com a busca, volta para a página 1 e também fica.
    const filtro = (nome: string) => page.getByRole('button', { name: nome, exact: true });
    await filtro('Não liberados').click();
    await expect(contagem).toHaveText(`3 de ${total}`);
    await filtro('Liberados').click();
    await expect(contagem).toHaveText(`21 de ${total}`);
    await expect(page.getByText('Página 1 de 2')).toBeVisible();
    await page.getByRole('button', { name: new RegExp(lista[0]) }).click();
    await voltar.click();
    await expect(filtro('Liberados')).toHaveAttribute('aria-pressed', 'true');
    await expect(contagem).toHaveText(`21 de ${total}`);
  } finally {
    await limpar(headers);
  }
});

test('mestre: nas arquivadas, a busca e a página também continuam', async ({ page }) => {
  const headers = await preparar();
  const s = Date.now().toString(36);
  const lista = nomes(21, s);
  try {
    await semear(headers, 'personagens?select=id,nome', lista.map((nome) => ({ tipo: 'PC', nome, dono_email: DONO, ativo: false })));
    await entrar(page, MESTRE);
    await page.getByRole('tab', { name: 'Arquivadas', exact: true }).click();
    await expect(page.locator('.lista-paginada__contagem')).toHaveText(/^\d+ fichas arquivadas$/);
    await page.getByLabel('Buscar por nome').fill(s);
    await page.getByRole('button', { name: 'Próxima' }).click();
    await page.locator('.ficha-item', { hasText: lista[20] }).click();
    await page.getByRole('button', { name: 'Voltar para a lista' }).click();
    await expect(page.getByRole('tab', { name: 'Arquivadas', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByLabel('Buscar por nome')).toHaveValue(s);
    await expect(page.getByText('Página 2 de 2')).toBeVisible();
    await expect(page.locator('.ficha-item', { hasText: lista[20] })).toBeVisible();
  } finally {
    await limpar(headers);
  }
});

test('jogador: volta para a busca em Personagens e relaciona alguém digitando o nome', async ({ page }) => {
  test.setTimeout(120_000);
  const pcId = await garantirPcAtivo(JOGADOR!, 'PC de teste E2E');
  const headers = await preparar();
  const s = Date.now().toString(36);
  const lista = nomes(24, s);
  const contagem = page.locator('.lista-paginada__contagem');

  try {
    const npcs = await semear(headers, 'personagens?select=id,nome', lista.map((nome) => ({ tipo: 'NPC', nome, liberado_ao_jogador: true })));

    await entrar(page, JOGADOR!);
    await irPara(page, 'Personagens');
    await page.getByRole('tab', { name: 'NPCs', exact: true }).click();
    await page.getByLabel('Buscar por nome').fill(s);
    await page.getByRole('button', { name: 'Próxima' }).click();
    await page.getByRole('button', { name: new RegExp(lista[23]) }).click();
    await page.getByRole('button', { name: /^Voltar/ }).click();
    await expect(page.getByLabel('Buscar por nome')).toHaveValue(s);
    await expect(page.getByText('Página 2 de 2')).toBeVisible();

    // Relações: até 8, sem campo de busca. A nona sai do seletor.
    const relacoes = await fetch(`${SUPABASE_URL}/rest/v1/relacoes?personagem_id=eq.${pcId}&select=id`, { headers });
    const faltam = 8 - ((await relacoes.json()) as unknown[]).length;
    expect(faltam, 'o PC de teste já tem relações demais').toBeGreaterThan(0);
    await semear(headers, 'relacoes', npcs.slice(0, faltam).map((npc) => ({ personagem_id: pcId, alvo_id: npc.id, afinidade: 5 })));
    await irPara(page, 'Relações');
    await expect(contagem).toHaveText('8 relações');
    await expect(page.getByLabel('Buscar por nome')).toHaveCount(0);

    const campo = page.getByRole('combobox', { name: 'Relacionar com' });
    const opcoes = page.getByRole('listbox').getByRole('option');
    const adicionar = page.getByRole('button', { name: 'Adicionar relação' });
    // Do campo ao botão de baixo, num só instante: as relações acima ainda podem
    // crescer, quando o brasão de ameaça chega.
    const distancia = () =>
      page.locator('.relacao-nova').evaluate((form) => {
        const topo = (seletor: string) => form.querySelector(seletor)!.getBoundingClientRect().top;
        return topo('button[type="submit"]') - topo('[role="combobox"]');
      });
    const antes = await distancia();
    // Quem já tem relação não aparece: a lista mostra os 5 primeiros do resto.
    await campo.fill(s);
    await expect(opcoes).toHaveCount(5);
    await expect(page.getByText(`Mais ${lista.length - faltam - 5}: continue digitando.`).first()).toBeVisible();
    expect(await distancia()).toBeCloseTo(antes, 0);
    // A lista inteira aparece, sem ficar atrás da barra de baixo.
    const aVista = () =>
      page.locator('.seletor-personagem__aviso').evaluate((aviso) => {
        const { left, bottom } = aviso.getBoundingClientRect();
        return document.elementFromPoint(left + 5, bottom - 2) === aviso;
      });
    await expect.poll(aVista).toBe(true);
    // Nem quando uma relação acima cresce com a lista já aberta.
    const crescer = (px: string) =>
      page.locator('.aba-relacoes__item').last().evaluate((item, valor) => {
        (item as HTMLElement).style.paddingBottom = valor;
      }, px);
    await crescer('150px');
    await expect.poll(aVista).toBe(true);
    await crescer('');
    await semSobra(page);

    // Texto sem escolha não vale; pelo teclado, escolhe e adiciona.
    await page.keyboard.press('Escape');
    await adicionar.click();
    await expect(page.getByText('Escolha um personagem da lista e uma afinidade de 1 a 10.')).toBeVisible();
    await campo.fill(lista[11].toUpperCase());
    await expect(opcoes).toHaveCount(1);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(campo).toHaveValue(lista[11]);
    await adicionar.click();
    await expect(page.locator('.aba-relacoes__item', { hasText: lista[11] })).toBeVisible();
    await expect(campo).toHaveValue('');

    // Com nove relações, a lista ganha a busca.
    await expect(contagem).toHaveText('9 relações');
    await page.getByLabel('Buscar por nome').fill(lista[11]);
    await expect(contagem).toHaveText('1 de 9');
    await expect(page.locator('.aba-relacoes__item')).toHaveCount(1);
  } finally {
    await limpar(headers);
  }
});

test('mestre: Contas lista os e-mails cadastrados, com busca', async ({ page }) => {
  const headers = await preparar();
  const novo = `e2e.busca.${Date.now().toString(36)}@exemplo.com`;
  try {
    await entrar(page, MESTRE);
    await page.getByRole('tab', { name: 'Contas', exact: true }).click();
    const contas = page.getByRole('region', { name: 'Contas cadastradas' });
    const contagem = contas.locator('.lista-paginada__contagem');
    await expect(contagem).toHaveText(/^\d+ contas$/);
    const total = Number((await contagem.innerText()).split(' ')[0]);

    await contas.getByLabel('Buscar por e-mail').fill('e2e.busca');
    await expect(contas.getByText(DONO, { exact: true })).toBeVisible();

    // Quem acabou de ser cadastrado entra na lista sem recarregar a página.
    await page.getByLabel('E-mail do jogador').fill(novo);
    await page.getByRole('button', { name: 'Cadastrar jogador' }).click();
    await expect(contas.getByText(novo, { exact: true })).toBeVisible();
    await expect(contagem).toHaveText(new RegExp(` de ${total + 1}$`));
    await semSobra(page);
  } finally {
    await fetch(`${SUPABASE_URL}/rest/v1/usuarios_autorizados?email=eq.${novo}`, { method: 'DELETE', headers });
  }
});

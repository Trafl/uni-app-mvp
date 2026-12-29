import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  apagarPersonagens,
  chaveSessao,
  garantirUsuarioTeste,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { irPara } from './navegacao';

// Maestrias e perícias em cards (spec 5.9; design/modelos/maestrias.html): o
// card só de leitura, o Editar que abre o formulário completo, e o texto não
// salvo que não se perde. A jogadora e o PC são só
// deste arquivo.

const MESTRE = 'unipolaris@gmail.com';
const DONA = 'e2e.cartoes.dona@exemplo.com';
const NOME = `E2E Cartoes ${Date.now().toString(36)}`;
const LONGO = `Em corridas **longas**, saltos e quedas, reduz a CD em 2. ${'Troca de lugar com um aliado por perto. '.repeat(7)}Fim.`;

let mestre: Record<string, string>;
let pcId: string;

async function rest(caminho: string, method: string, corpo?: unknown) {
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    method,
    headers: { ...mestre, Prefer: 'return=representation' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await resposta.text();
  expect(resposta.ok, texto).toBeTruthy();
  return JSON.parse(texto || '[]') as Record<string, unknown>[];
}

async function limpar() {
  await apagarPersonagens('nome=like.E2E Cartoes *', mestre);
  await rest(`usuarios_autorizados?email=eq.${DONA}`, 'DELETE');
}

async function abrir(browser: Browser, width: number): Promise<Page> {
  const sessao = await sessaoLocal(DONA);
  const contexto = await browser.newContext({ viewport: { width, height: 844 } });
  await contexto.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    chaveSessao(),
    JSON.stringify(sessao),
  ]);
  const pagina = await contexto.newPage();
  await pagina.goto('/');
  await habilidades(pagina);
  return pagina;
}

const habilidades = (pagina: Page) => pagina.getByRole('tab', { name: 'Habilidades' }).click();
const card = (pagina: Page, nome: string) =>
  pagina.locator('.cartao-habilidade', { has: pagina.getByRole('heading', { name: nome, exact: true }) });
const editar = (pagina: Page, nome: string) => pagina.getByRole('button', { name: `Editar ${nome}`, exact: true });

async function conferirTela(pagina: Page) {
  expect(await pagina.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    pagina.viewportSize()!.width,
  );
  const { violations } = await new AxeBuilder({ page: pagina })
    .include('.cartoes-habilidade')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

test.beforeEach(async () => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  mestre = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar();
  await rest('usuarios_autorizados', 'POST', { email: DONA, papel: 'jogador' });
  await garantirUsuarioTeste(DONA);
  const [pc] = await rest('personagens?select=id', 'POST', { tipo: 'PC', nome: NOME, dono_email: DONA, ativo: true });
  pcId = String(pc.id);
  const linha = { personagem_id: pcId, tipo: 'aprendizado', raridade: 'comum', nivel: 1, pontos: 0, acoes_extras: 0 };
  await rest('maestrias_personagem', 'POST', [
    { ...linha, nome: 'Passo', tipo: 'reset', raridade: 'lendaria', atributo: 'AGI', acoes_extras: 1, efeito_md: LONGO, ordem: 0 },
    { ...linha, nome: 'Casca', atributo: 'CON', pontos: 40, efeito_md: 'Resiste ao frio.', ordem: 1 },
    { ...linha, nome: 'Vigia', atributo: 'PER', efeito_md: '', ordem: 2 },
  ]);
  await rest('pericias_personagem', 'POST', [
    { personagem_id: pcId, nome: 'Escalada', nivel: null, atributo: null, custo: '', efeito_md: '', ordem: 0 },
    { personagem_id: pcId, nome: 'Nado', nivel: 3, atributo: 'CON', custo: '50 de Estamina', efeito_md: 'Atravessa **rios**.', ordem: 1 },
  ]);
});

test.afterEach(async () => {
  if (mestre) await limpar();
});

test('390 px: o card só mostra, e o Ver mais abre o efeito longo', async ({ browser }) => {
  const pagina = await abrir(browser, 390);
  const passo = card(pagina, 'Passo');
  await expect(passo).toContainText('Lendária');
  await expect(passo).toContainText('+1 ação por turno');
  await expect(passo).toContainText('Sobe no próximo reset');
  await expect(passo.locator('strong', { hasText: 'longas' })).toBeVisible();
  await expect(card(pagina, 'Casca')).toContainText('Faltam 60 pontos para o nível 2');
  await expect(card(pagina, 'Nado')).toContainText('Custo: 50 de Estamina');
  await expect(card(pagina, 'Escalada')).not.toContainText('Nível');
  await expect(pagina.locator('.maestria-card, .pericia-card')).toHaveCount(0);

  // Só o efeito que passa de três linhas ganha o botão.
  await expect(pagina.getByRole('button', { name: /^Ver mais de/ })).toHaveCount(1);
  const curto = (await passo.boundingBox())!.height;
  await pagina.getByRole('button', { name: 'Ver mais de Passo' }).click();
  await expect.poll(async () => (await passo.boundingBox())!.height).toBeGreaterThan(curto + 40);
  await pagina.getByRole('button', { name: 'Ver menos de Passo' }).click();
  await expect.poll(async () => (await passo.boundingBox())!.height).toBe(curto);
  await conferirTela(pagina);
  await pagina.context().close();
});

test('390 px: Editar abre tudo, e o texto não salvo resiste a fechar, trocar de aba e recarregar', async ({ browser }) => {
  test.setTimeout(120_000);
  const pagina = await abrir(browser, 390);
  await editar(pagina, 'Casca').click();
  const formulario = pagina.locator('.maestria-card');
  await expect(pagina.getByRole('button', { name: 'Fechar edição de Casca' })).toBeFocused();
  for (const campo of ['Nome', 'Pontos', 'Ações extras']) {
    await expect(formulario.getByRole('textbox', { name: campo, exact: true })).toBeVisible();
  }
  for (const campo of ['Tipo', 'Raridade', 'Nível', 'Atributo']) {
    await expect(formulario.getByRole('combobox', { name: campo, exact: true })).toBeVisible();
  }
  for (const nome of ['Apagar maestria', 'Salvar maestria', 'Arrastar para reordenar maestria Casca']) {
    await expect(formulario.getByRole('button', { name: nome })).toBeVisible();
  }
  await expect(formulario.getByRole('button', { name: 'Descartar mudanças' })).toHaveCount(0);
  await conferirTela(pagina);

  await formulario.getByLabel('Pontos').fill('70');
  await formulario.getByRole('button', { name: 'Fechar edição de Casca' }).click();
  await expect(editar(pagina, 'Casca')).toBeFocused();
  await expect(card(pagina, 'Casca')).toContainText('Mudança não salva');

  await pagina.getByRole('tab', { name: 'Resumo' }).click();
  await habilidades(pagina);
  await expect(card(pagina, 'Casca')).toContainText('Mudança não salva');
  await pagina.reload();
  await habilidades(pagina);
  await expect(card(pagina, 'Casca')).toContainText('Mudança não salva');
  await editar(pagina, 'Casca').click();
  await expect(formulario.getByLabel('Pontos')).toHaveValue('70');

  // O erro aparece dentro do formulário, e nada se perde.
  await formulario.getByLabel('Pontos').fill('abc');
  await formulario.getByRole('button', { name: 'Salvar maestria' }).click();
  await expect(formulario.getByRole('alert')).toHaveText('Pontos deve ser um inteiro maior ou igual a zero.');
  await formulario.getByLabel('Pontos').fill('70');
  await formulario.getByRole('button', { name: 'Salvar maestria' }).click();
  await expect(card(pagina, 'Casca')).toContainText('Faltam 30 pontos para o nível 2');
  await expect(pagina.getByText('Mudança não salva')).toHaveCount(0);
  expect(await rest(`maestrias_personagem?personagem_id=eq.${pcId}&nome=eq.Casca&select=pontos`, 'GET')).toEqual([{ pontos: 70 }]);

  // Descartar volta ao salvo.
  await editar(pagina, 'Nado').click();
  const pericia = pagina.locator('.pericia-card');
  await pericia.getByLabel('Custo').fill('80');
  await pericia.getByRole('button', { name: 'Descartar mudanças' }).click();
  await expect(pericia.getByLabel('Custo')).toHaveValue('50 de Estamina');
  await pagina.context().close();
});

test('390 px: adicionar já abre a edição, arrastar muda a ordem e apagar tira o card', async ({ browser }) => {
  const pagina = await abrir(browser, 390);
  await pagina.getByRole('button', { name: 'Adicionar perícia' }).click();
  const pericia = pagina.locator('.pericia-card');
  await expect(pericia.getByLabel('Nome')).toBeFocused();
  await pericia.getByLabel('Nome').fill('Remo');
  await pericia.getByRole('button', { name: 'Salvar perícia' }).click();
  await expect(card(pagina, 'Remo')).toBeVisible();

  // Pelo teclado: a alça da maestria aberta passa por cima da de cima.
  await editar(pagina, 'Vigia').click();
  await pagina.getByRole('button', { name: 'Arrastar para reordenar maestria Vigia' }).focus();
  await pagina.keyboard.press('Space');
  await pagina.waitForTimeout(300);
  await pagina.keyboard.press('ArrowUp');
  await pagina.waitForTimeout(300);
  await pagina.keyboard.press('Space');
  await expect.poll(() => rest(`maestrias_personagem?personagem_id=eq.${pcId}&select=nome&order=ordem`, 'GET'))
    .toEqual([{ nome: 'Passo' }, { nome: 'Vigia' }, { nome: 'Casca' }]);
  await pagina.getByRole('button', { name: 'Fechar edição de Vigia' }).click();

  // Com o ponteiro, para baixo: o formulário alto passa o card de baixo.
  await editar(pagina, 'Passo').click();
  const alca = pagina.getByRole('button', { name: 'Arrastar para reordenar maestria Passo' });
  await alca.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  const { x, y } = (await alca.boundingBox())!;
  await pagina.mouse.move(x + 20, y + 20);
  await pagina.mouse.down();
  await pagina.mouse.move(x + 20, y + 60, { steps: 5 });
  await pagina.mouse.move(x + 20, y + 130, { steps: 10 });
  await pagina.waitForTimeout(300);
  await pagina.mouse.up();
  await expect.poll(() => rest(`maestrias_personagem?personagem_id=eq.${pcId}&select=nome&order=ordem`, 'GET'))
    .toEqual([{ nome: 'Vigia' }, { nome: 'Passo' }, { nome: 'Casca' }]);
  await pagina.getByRole('button', { name: 'Fechar edição de Passo' }).click();
  await editar(pagina, 'Vigia').click();

  pagina.on('dialog', (dialogo) => void dialogo.accept());
  await pagina.getByRole('button', { name: 'Apagar maestria' }).click();
  await expect(pagina.locator('.maestria-card')).toHaveCount(0);
  await expect(card(pagina, 'Vigia')).toHaveCount(0);
  await pagina.context().close();
});

for (const largura of [820, 1280]) {
  test(`${largura} px: os mesmos cards, lado a lado, e o formulário aberto usa a largura toda`, async ({ browser }) => {
    const pagina = await abrir(browser, largura);
    const passo = card(pagina, 'Passo');
    const casca = card(pagina, 'Casca');
    await expect(pagina.locator('.maestria-card, .pericia-card')).toHaveCount(0);
    const [a, b] = [(await passo.boundingBox())!, (await casca.boundingBox())!];
    expect(b.x).toBeGreaterThan(a.x + a.width);
    expect(Math.abs(b.y - a.y)).toBeLessThan(1);
    expect(Math.abs(b.height - a.height)).toBeLessThan(1);
    await conferirTela(pagina);

    await editar(pagina, 'Casca').click();
    const formulario = pagina.locator('.maestria-card');
    await expect(pagina.getByRole('button', { name: 'Fechar edição de Casca' })).toBeFocused();
    expect((await formulario.boundingBox())!.width).toBeGreaterThan(a.width * 1.8);
    await conferirTela(pagina);
    await formulario.getByLabel('Pontos').fill('70');
    await formulario.getByRole('button', { name: 'Fechar edição de Casca' }).click();
    await pagina.reload();
    await habilidades(pagina);
    await expect(casca).toContainText('Mudança não salva');
    await pagina.context().close();
  });
}

test('390 px: o jogador que vê um NPC liberado lê os cards, sem Editar', async ({ browser }) => {
  const [npc] = await rest('personagens?select=id', 'POST', { tipo: 'NPC', nome: `${NOME} NPC`, liberado_ao_jogador: true });
  await rest('maestrias_personagem', 'POST', {
    personagem_id: npc.id, nome: 'Rugido', atributo: 'CAR', efeito_md: 'Assusta.', visivel_ao_jogador: true,
  });
  const pagina = await abrir(browser, 390);
  await irPara(pagina, 'Personagens');
  await pagina.getByRole('tab', { name: 'NPCs' }).click();
  await pagina.getByRole('button', { name: new RegExp(`${NOME} NPC`) }).click();
  await expect(card(pagina, 'Rugido')).toContainText('Assusta.');
  await expect(pagina.getByRole('button', { name: /^Editar/ })).toHaveCount(0);
  await conferirTela(pagina);
  await pagina.context().close();
});

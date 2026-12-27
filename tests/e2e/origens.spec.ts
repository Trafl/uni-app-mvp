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

// Origem de cada modificador (F17.11): as pílulas no atributo, nos passivos e na
// gaveta Cálculos, e o nome do item que o mestre escondeu. A jogadora, o PC, o
// NPC e os itens são só deste arquivo.

const MESTRE = 'unipolaris@gmail.com';
const DONA = 'e2e.origens.dona@exemplo.com';
const SUFIXO = Date.now().toString(36);
const PC = `E2E Origens PC ${SUFIXO}`;
const NPC = `E2E Origens NPC ${SUFIXO}`;
const ESCONDIDO = 'Relíquia Secreta';

let mestre: Record<string, string>;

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
  await rest('itens?id=like.E2EORIG*', 'DELETE');
  await apagarPersonagens('nome=like.E2E Origens *', mestre);
  await rest(`usuarios_autorizados?email=eq.${DONA}`, 'DELETE');
}

async function abrir(browser: Browser, email: string, viewport: { width: number; height: number }): Promise<Page> {
  const sessao = await sessaoLocal(email);
  const contexto = await browser.newContext({ viewport });
  await contexto.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    chaveSessao(),
    JSON.stringify(sessao),
  ]);
  const pagina = await contexto.newPage();
  await pagina.goto('/');
  return pagina;
}

type Efeito = { alvo: string; valor: number; tipo?: string; conta_recursos?: boolean };

async function equipar(id: string, nome: string, personagem: string, efeitos: Efeito[], visivel = false) {
  await rest('itens', 'POST', {
    id, nome, personagem_id: personagem, categoria: 'equipamento', ativo: true, visivel_ao_jogador: visivel,
  });
  for (const [ordem, efeito] of efeitos.entries()) await rest('efeitos_item', 'POST', { tipo: 'fixo', ordem, ...efeito, item_id: id });
}

async function pontos(personagem: string, valores: Record<string, number>) {
  for (const [codigo, valor] of Object.entries(valores)) {
    await rest(`atributos_personagem?personagem_id=eq.${personagem}&codigo=eq.${codigo}`, 'PATCH', { valor, dado: 'D6' });
  }
}

const cartao = (pagina: Page, codigo: string) =>
  pagina.locator('.atributo-card').filter({ has: pagina.locator('.atributo-card__codigo', { hasText: new RegExp(`^${codigo}$`) }) });
const passivo = (pagina: Page, campo: string) => pagina.locator(`.passivo-cartao--${campo}`);
const pilula = (pagina: Page, texto: string) => pagina.locator('.parcela', { hasText: texto });
const semRolagem = async (pagina: Page) =>
  expect(await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

test.beforeEach(async () => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  mestre = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar();
  await rest('usuarios_autorizados', 'POST', [{ email: DONA, papel: 'jogador' }]);
  await garantirUsuarioTeste(DONA);
});

test.afterEach(async () => {
  if (mestre) await limpar();
});

test('origens: cada valor a mais diz de onde veio, e desequipar tira a pílula', async ({ browser }) => {
  const [{ id }] = await rest('personagens?select=id', 'POST', { tipo: 'PC', nome: PC, dono_email: DONA, ativo: true });
  const pc = String(id);
  await pontos(pc, { FOR: 435, AGI: 603 });
  await rest('maestrias_personagem', 'POST', { personagem_id: pc, nome: 'Passo leve', atributo: 'AGI', acoes_extras: 1 });
  await rest('bonus_ficha', 'POST', { personagem_id: pc, campo: 'hp', valor: 500, nota: 'Bênção do templo' });
  await equipar('E2EORIG001', 'Espada Longa', pc, [{ alvo: 'FOR', valor: 300 }, { alvo: 'hp', valor: 10, tipo: 'percentual' }]);
  await equipar('E2EORIG002', 'Armadura Pesada', pc, [{ alvo: 'AGI', valor: -30 }]);

  // O mestre lê as pílulas na ficha e na gaveta Cálculos.
  const mesa = await abrir(browser, MESTRE, { width: 1366, height: 800 });
  await irPara(mesa, 'Fichas');
  await mesa.getByRole('tab', { name: 'PCs', exact: true }).click();
  await mesa.getByRole('searchbox').first().fill(PC);
  await mesa.getByRole('button', { name: new RegExp(PC) }).first().click();
  await expect(cartao(mesa, 'FOR')).toContainText('+300 de Espada Longa');
  await mesa.getByRole('button', { name: 'Cálculos', exact: true }).click();
  const conta = (regra: string) => mesa.getByRole('group', { name: `Nesta ficha: ${regra}` });
  await expect(conta('Vida máxima').locator('.parcela')).toHaveText([/\+120 \(10%\) de Espada Longa/, /\+500 de Bênção do templo/]);
  await expect(conta('Vida máxima')).toContainText('= 1.820');
  await expect(conta('Ações por turno')).toContainText('+1 de Passo leve');
  await mesa.context().close();

  // A jogadora, no celular.
  const pagina = await abrir(browser, DONA, { width: 390, height: 844 });
  const forca = cartao(pagina, 'FOR');
  await expect(forca.locator('.atributo-total')).toContainText('735');
  await expect(forca.getByRole('img', { name: 'Equipamento' })).toBeVisible();
  await expect(cartao(pagina, 'AGI').locator('.parcela--menos')).toContainText('−30 de Armadura Pesada');
  await expect(cartao(pagina, 'PER').locator('.atributo-total')).toHaveCount(0);
  await expect(passivo(pagina, 'hp')).toContainText('1.200 + 620 de bônus');
  await expect(passivo(pagina, 'hp').locator('.parcela')).toHaveText([/\+120 \(10%\) de Espada Longa/, /\+500 de Bênção do templo/]);
  await expect(passivo(pagina, 'carga')).toContainText('+225 kg pela FOR de Espada Longa');
  await expect(passivo(pagina, 'acoes_turno')).toContainText('2 + 1 de bônus');
  await expect(passivo(pagina, 'acoes_turno').getByRole('img', { name: 'Maestria' })).toBeVisible();
  await semRolagem(pagina);

  await irPara(pagina, 'Itens');
  await pagina.locator('.aba-itens__item', { hasText: 'Espada Longa' }).getByRole('button', { name: 'Desativar' }).click();
  await irPara(pagina, 'Ficha');
  await expect(passivo(pagina, 'hp')).toContainText('1.200 + 500 de bônus');
  await expect(pilula(pagina, 'Espada Longa')).toHaveCount(0);
  await expect(forca.locator('.atributo-total')).toHaveCount(0);
  await expect(cartao(pagina, 'AGI')).toContainText('−30 de Armadura Pesada');
  await pagina.context().close();
});

test('origens: o nome do item escondido do NPC não chega à jogadora', async ({ browser }) => {
  await rest('personagens?select=id', 'POST', { tipo: 'PC', nome: PC, dono_email: DONA, ativo: true });
  const [{ id }] = await rest('personagens?select=id', 'POST', {
    tipo: 'NPC', nome: NPC, liberado_ao_jogador: true, atributos_liberados_ao_jogador: true,
  });
  const npc = String(id);
  await pontos(npc, { FOR: 200 });
  await equipar('E2EORIG003', 'Machado à Vista', npc, [{ alvo: 'FOR', valor: 100 }], true);
  await equipar('E2EORIG004', ESCONDIDO, npc, [{ alvo: 'FOR', valor: 40 }, { alvo: 'hp', valor: 10, tipo: 'percentual' }]);

  const pagina = await abrir(browser, DONA, { width: 390, height: 844 });
  await expect(pagina.getByRole('heading', { name: PC, level: 1 })).toBeVisible();
  const respostas: Promise<string>[] = [];
  pagina.on('response', (resposta) => {
    if (resposta.url().includes('/rest/v1/')) respostas.push(resposta.text().catch(() => ''));
  });
  await irPara(pagina, 'Personagens');
  await pagina.getByRole('tab', { name: 'NPCs' }).click();
  await pagina.getByLabel('Buscar por nome').fill(NPC);
  await pagina.getByRole('button', { name: new RegExp(NPC) }).click();

  await expect(cartao(pagina, 'FOR')).toContainText('+100 de Machado à Vista');
  const tabela = pagina.getByRole('table', { name: 'Passivos' });
  await expect(tabela.getByRole('row', { name: /^Carga/ })).toContainText('+75 kg');
  await expect(tabela).toContainText('+75 kg pela FOR de Machado à Vista');
  await expect(pagina.getByText('Machado à Vista', { exact: true })).toBeVisible();
  await expect(pagina.locator('body')).not.toContainText(ESCONDIDO);
  const corpos = await Promise.all(respostas);
  expect(corpos.some((corpo) => corpo.includes('Machado à Vista'))).toBe(true);
  expect(corpos.some((corpo) => corpo.includes(ESCONDIDO))).toBe(false);
  await semRolagem(pagina);
  await pagina.context().close();
});

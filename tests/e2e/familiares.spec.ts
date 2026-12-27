import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  apagarPersonagens,
  chaveSessao,
  garantirUsuarioTeste,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { escolherPersonagem, irPara } from './navegacao';

// Familiares (F17.3, spec 5.14). Os jogadores e os personagens são só deste
// arquivo, criados e apagados pelo mestre.

const MESTRE = 'unipolaris@gmail.com';
const DONA = 'e2e.familiar.dona@exemplo.com';
const OUTRO = 'e2e.familiar.outro@exemplo.com';
const SUFIXO = Date.now().toString(36);
const TRAFAL = `E2E Fam Trafal ${SUFIXO}`;
const KAEL = `E2E Fam Kael ${SUFIXO}`;
const BRASA = `E2E Fam Brasa ${SUFIXO}`;
const OLMO = `E2E Fam Olmo ${SUFIXO}`;
const FAGULHA = `E2E Fam Fagulha ${SUFIXO}`;
const CELULAR = { width: 390, height: 844 };

let mestre: Record<string, string>;
const id: Record<string, string> = {};

async function rest(caminho: string, method: string, corpo?: unknown) {
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    method,
    headers: { ...mestre, Prefer: 'return=representation' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await resposta.text();
  expect(resposta.ok, texto).toBeTruthy();
  return JSON.parse(texto || 'null') as Record<string, unknown>[];
}

const ligar = (familiar: string, dono: string, afinidade: number, nota: string) =>
  rest('rpc/ligar_familiar', 'POST', {
    p_personagem: id[familiar],
    p_vinculado_a: id[dono],
    p_afinidade: afinidade,
    p_nota: nota,
  });

async function limpar() {
  await apagarPersonagens('nome=like.E2E Fam *', mestre);
  await rest(`usuarios_autorizados?email=in.(${DONA},${OUTRO})`, 'DELETE');
}

async function abrir(browser: Browser, email: string, viewport = CELULAR): Promise<Page> {
  const contexto = await browser.newContext({ viewport });
  await contexto.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    chaveSessao(),
    JSON.stringify(await sessaoLocal(email)),
  ]);
  const pagina = await contexto.newPage();
  await pagina.goto('/');
  return pagina;
}

const semRolagem = async (pagina: Page) =>
  expect(await pagina.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(CELULAR.width);

const linha = (pagina: Page, nome: string): Locator =>
  pagina.getByRole('listitem').filter({ has: pagina.getByRole('button', { name: `Abrir a ficha de ${nome}` }) });

test.beforeEach(async () => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  mestre = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar();
  await rest('usuarios_autorizados', 'POST', [DONA, OUTRO].map((email) => ({ email, papel: 'jogador' })));
  await garantirUsuarioTeste(DONA);
  await garantirUsuarioTeste(OUTRO);
  const criados = await rest('personagens?select=id,nome', 'POST', [
    { tipo: 'PC', nome: TRAFAL, dono_email: DONA },
    { tipo: 'PC', nome: KAEL, dono_email: OUTRO },
    { tipo: 'NPC', nome: BRASA, dono_email: null },
    { tipo: 'NPC', nome: OLMO, dono_email: null },
  ]);
  for (const personagem of criados) id[String(personagem.nome)] = String(personagem.id);
  await rest(`ficha_sistema?personagem_id=eq.${id[BRASA]}`, 'PATCH', {
    nivel: 6,
    raca: 'Salamandra',
    hp_base: 900,
    hp_atual: 500,
  });
});

test.afterEach(async () => {
  if (mestre) await limpar();
});

test('o mestre liga um NPC, a jogadora usa o atalho e lê a ficha, e o mestre desfaz', async ({ browser }) => {
  const doMestre = await abrir(browser, MESTRE);
  await doMestre.getByRole('tab', { name: 'Familiares' }).click();
  await doMestre.getByRole('button', { name: 'Ligar personagem' }).click();
  const dialogo = doMestre.getByRole('dialog', { name: 'Ligar personagem' });
  const personagem = dialogo.getByRole('combobox', { name: 'Personagem' });
  await expect(personagem).toBeFocused();

  // Sem escolher, o diálogo explica e continua aberto.
  await dialogo.getByRole('button', { name: 'Ligar', exact: true }).click();
  await expect(dialogo.getByRole('alert')).toHaveText('Escolha o personagem na lista.');

  // O primeiro Esc fecha só a lista; a lista aberta cabe na tela.
  const dono = dialogo.getByRole('combobox', { name: 'Ligar a' });
  await dono.fill('E2E Fam');
  const opcoes = dialogo.getByRole('listbox');
  await expect(opcoes.getByRole('option').last()).toBeInViewport({ ratio: 1 });
  await dono.press('Escape');
  await expect(opcoes).toHaveCount(0);
  await expect(dialogo).toBeVisible();

  await escolherPersonagem(personagem, BRASA);
  await escolherPersonagem(dono, TRAFAL);
  await dialogo.getByLabel('Nota do vínculo').fill('Pacto de fogo');
  await dialogo.getByLabel('Afinidade inicial (1 a 10)').selectOption('8');
  await semRolagem(doMestre);
  await dialogo.getByRole('button', { name: 'Ligar', exact: true }).click();
  await expect(doMestre.getByText(`${BRASA} agora é familiar de ${TRAFAL}.`)).toBeFocused();
  await expect(linha(doMestre, BRASA)).toContainText(`ligado a ${TRAFAL} · PC`);
  await semRolagem(doMestre);

  // A busca acha por quem está ligado; NPCs mostra só quem não tem vínculo.
  await doMestre.getByLabel('Buscar por nome ou por quem está ligado').fill(TRAFAL);
  await expect(linha(doMestre, BRASA)).toBeVisible();
  await doMestre.getByRole('tab', { name: 'NPCs' }).click();
  await doMestre.getByLabel('Buscar por nome').fill('E2E Fam');
  await expect(doMestre.getByRole('button', { name: new RegExp(OLMO) })).toBeVisible();
  await expect(doMestre.getByRole('button', { name: new RegExp(BRASA) })).toHaveCount(0);

  // A jogadora: o NPC não está liberado, e mesmo assim a aba aparece.
  const daJogadora = await abrir(browser, DONA);
  await daJogadora.getByRole('tab', { name: 'Familiares' }).click();
  const cartao = daJogadora.getByRole('listitem').filter({ hasText: BRASA });
  await expect(cartao.getByRole('img', { name: 'Afinidade 8 de 10' })).toBeVisible();
  await expect(cartao).toContainText('Pacto de fogo');
  await expect(cartao).toContainText('Salamandra');
  await expect(cartao.getByRole('button', { name: /afinidade/i })).toHaveCount(0);
  await semRolagem(daJogadora);

  await cartao.getByLabel(`Valor a adicionar ou subtrair de ${BRASA}`).fill('30');
  await cartao.getByRole('button', { name: `Subtrair 30 de Vida de ${BRASA}` }).click();
  await expect(cartao.getByRole('progressbar', { name: `Vida atual de ${BRASA}` })).toHaveAttribute('aria-valuenow', '470');
  expect(await rest(`ficha_sistema?personagem_id=eq.${id[BRASA]}&select=hp_atual`, 'GET')).toEqual([{ hp_atual: 470 }]);

  // A ficha: só o campo do atalho.
  await cartao.getByRole('button', { name: `Abrir a ficha de ${BRASA}` }).click();
  await expect(daJogadora.getByRole('heading', { level: 1, name: BRASA })).toBeVisible();
  await expect(daJogadora.getByRole('heading', { name: 'Atributos' })).toBeVisible();
  await expect(daJogadora.getByText(`Ligado a ${TRAFAL}`)).toBeVisible();
  await expect(daJogadora.locator('main input, main select, main textarea, [contenteditable=true]')).toHaveCount(1);
  await semRolagem(daJogadora);
  await daJogadora.getByRole('button', { name: `Voltar para ${TRAFAL}` }).click();
  await expect(daJogadora.getByRole('button', { name: `Abrir a ficha de ${BRASA}` })).toBeFocused();

  // Nas Relações, a linha é marcada: a nota muda, a afinidade não.
  await irPara(daJogadora, 'Relações');
  const relacao = daJogadora.locator('.aba-relacoes__item').filter({ hasText: BRASA });
  await expect(relacao.getByText('familiar', { exact: true })).toBeVisible();
  await relacao.getByRole('button', { name: 'Editar' }).click();
  await expect(relacao.getByLabel('Afinidade (1 a 10)')).toHaveCount(0);
  await expect(relacao.getByRole('button', { name: 'Remover' })).toHaveCount(0);
  await relacao.getByLabel('Nota curta').fill('Amigos');
  await relacao.getByRole('button', { name: 'Salvar' }).click();
  await expect(relacao.locator('.aba-relacoes__nota')).toHaveText('Amigos');

  // O mestre desfaz: a aba some, e o NPC volta para a lista.
  await doMestre.getByRole('tab', { name: 'Familiares' }).click();
  await doMestre.getByRole('button', { name: `Desfazer o vínculo de ${BRASA}` }).click();
  await doMestre.getByRole('dialog').getByRole('button', { name: 'Desfazer vínculo' }).click();
  await expect(doMestre.getByText(`${BRASA} voltou para a lista de NPCs.`)).toBeVisible();
  await expect(linha(doMestre, BRASA)).toHaveCount(0);
  await irPara(daJogadora, 'Ficha');
  await expect(daJogadora.getByRole('tab', { name: 'Versões' })).toBeVisible();
  await expect(daJogadora.getByRole('tab', { name: 'Familiares' })).toHaveCount(0);

  await doMestre.context().close();
  await daJogadora.context().close();
});

test('mestre: cria, passa o vínculo sem oferecer círculo e muda a afinidade na ficha', async ({ browser }) => {
  await ligar(BRASA, TRAFAL, 8, 'Pacto de fogo');
  const pagina = await abrir(browser, MESTRE, { width: 1280, height: 900 });
  await pagina.getByRole('tab', { name: 'Familiares' }).click();

  await pagina.getByRole('button', { name: 'Novo familiar' }).click();
  const novo = pagina.getByRole('dialog', { name: 'Novo familiar' });
  await novo.getByLabel('Nome do familiar').fill(FAGULHA);
  await escolherPersonagem(novo.getByRole('combobox', { name: 'Ligar a' }), BRASA);
  await novo.getByRole('button', { name: 'Criar e ligar' }).click();
  await expect(linha(pagina, FAGULHA)).toContainText(`ligado a ${BRASA} · Familiar`);

  await pagina.getByRole('button', { name: `Passar o vínculo de ${BRASA}` }).click();
  const passar = pagina.getByRole('dialog', { name: `Passar o vínculo de ${BRASA}` });
  await expect(passar).toContainText(`Hoje: ligado a ${TRAFAL} (PC). Quem está ligado a ${BRASA} continua ligado.`);
  const para = passar.getByRole('combobox', { name: 'Passar para' });
  await para.fill('E2E Fam');
  // Fora: ele mesmo, quem está ligado a ele e o dono de hoje.
  await expect(passar.getByRole('listbox').getByRole('option')).toHaveCount(2);
  await escolherPersonagem(para, OLMO);
  await passar.getByRole('button', { name: 'Passar vínculo' }).click();
  await expect(linha(pagina, BRASA)).toContainText(`ligado a ${OLMO} · NPC`);

  // Da ficha do familiar à do familiar dele, e de volta.
  await pagina.getByRole('button', { name: `Abrir a ficha de ${BRASA}` }).click();
  await expect(pagina.getByText(`Ligado a ${OLMO}`)).toBeVisible();
  await pagina.getByRole('tab', { name: 'Familiares' }).last().click();
  await pagina.getByRole('button', { name: `Mudar a afinidade com ${FAGULHA}` }).click();
  await pagina.getByLabel('Afinidade (1 a 10)').selectOption('9');
  await pagina.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(pagina.getByRole('img', { name: 'Afinidade 9 de 10' })).toBeVisible();
  await pagina.getByRole('button', { name: `Abrir a ficha de ${FAGULHA}` }).click();
  await expect(pagina.getByRole('heading', { level: 1, name: FAGULHA })).toBeVisible();
  await pagina.getByRole('button', { name: `Voltar para ${BRASA}` }).click();
  await expect(pagina.getByRole('button', { name: `Abrir a ficha de ${FAGULHA}` })).toBeFocused();
  await pagina.context().close();
});

test('PC ligado: o jogador dele continua editando, e a outra jogadora só lê e usa o atalho', async ({ browser }) => {
  await ligar(KAEL, TRAFAL, 3, 'Controle forçado');

  const doKael = await abrir(browser, OUTRO);
  await expect(doKael.getByText(`Ligado a ${TRAFAL}`)).toBeVisible();
  await expect(doKael.getByText('Controle forçado')).toHaveCount(0);
  await expect(doKael.getByRole('button', { name: 'Salvar recursos' })).toBeVisible();
  // Ao rolar, o cabeçalho reduzido esconde o vínculo.
  await doKael.getByRole('button', { name: 'Salvar recursos' }).scrollIntoViewIfNeeded();
  await doKael.mouse.wheel(0, 900);
  await expect(doKael.getByText(`Ligado a ${TRAFAL}`)).toBeHidden();
  await doKael.context().close();

  const daJogadora = await abrir(browser, DONA);
  await daJogadora.getByRole('tab', { name: 'Familiares' }).click();
  await daJogadora.getByRole('button', { name: `Abrir a ficha de ${KAEL}` }).click();
  await expect(daJogadora.getByText('Só o mestre e o jogador deste personagem alteram esta ficha.')).toBeVisible();
  await expect(daJogadora.getByRole('button', { name: 'Salvar recursos' })).toHaveCount(0);
  await daJogadora.context().close();

  const doMestre = await abrir(browser, MESTRE);
  await doMestre.getByLabel('Buscar por nome').fill(KAEL);
  await expect(doMestre.getByRole('button', { name: new RegExp(KAEL) })).toBeVisible();
  await doMestre.getByRole('tab', { name: 'Familiares' }).click();
  await expect(linha(doMestre, KAEL)).toContainText('PC: a ficha continua com o jogador dele');
  await doMestre.context().close();
});

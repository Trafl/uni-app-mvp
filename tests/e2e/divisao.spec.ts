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

// Divisão de status e bônus de afinidade (F17.10, spec 5.14). A jogadora e os
// personagens são só deste arquivo, criados e apagados pelo mestre.

const MESTRE = 'unipolaris@gmail.com';
const DONA = 'e2e.divisao.dona@exemplo.com';
const SUFIXO = Date.now().toString(36);
const TRAFAL = `E2E Div Trafal ${SUFIXO}`;
const BRASA = `E2E Div Brasa ${SUFIXO}`;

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

async function limpar() {
  await apagarPersonagens('nome=like.E2E Div *', mestre);
  await rest(`usuarios_autorizados?email=eq.${DONA}`, 'DELETE');
}

async function abrir(browser: Browser, email: string, viewport: { width: number; height: number }): Promise<Page> {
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
  expect(
    await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(0);

/** O que a ficha da Trafal recebe, como o banco entrega. */
const recebido = async () =>
  Object.fromEntries(
    (await rest('rpc/divisao_recebida', 'POST', { p_personagem: id[TRAFAL] })).map((l) => [l.alvo, l.valor]),
  );

const conta = (pagina: Page, regra: string): Locator =>
  pagina.getByRole('group', { name: `Nesta ficha: ${regra}`, exact: true });

test.beforeEach(async () => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  mestre = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar();
  await rest('usuarios_autorizados', 'POST', { email: DONA, papel: 'jogador' });
  await garantirUsuarioTeste(DONA);
  const criados = await rest('personagens?select=id,nome', 'POST', [
    { tipo: 'PC', nome: TRAFAL, dono_email: DONA },
    { tipo: 'NPC', nome: BRASA, dono_email: null },
  ]);
  for (const personagem of criados) id[String(personagem.nome)] = String(personagem.id);
  for (const [nome, valor] of [[TRAFAL, 400], [BRASA, 212]] as const) {
    await rest(`atributos_personagem?personagem_id=eq.${id[nome]}`, 'PATCH', { valor, dado: 'D20' });
    await rest(`ficha_sistema?personagem_id=eq.${id[nome]}`, 'PATCH', { hp_base: 1000, estamina_base: 500 });
  }
  await rest('rpc/ligar_familiar', 'POST', {
    p_personagem: id[BRASA],
    p_vinculado_a: id[TRAFAL],
    p_afinidade: 8,
    p_nota: 'Pacto de fogo',
  });
});

test.afterEach(async () => {
  if (mestre) await limpar();
});

test('o mestre liga a divisão, e a ficha de quem recebe mostra cada parcela com o nome', async ({ browser }) => {
  const doMestre = await abrir(browser, MESTRE, { width: 390, height: 844 });
  await doMestre.getByRole('tab', { name: 'Familiares' }).click();
  await doMestre.getByRole('button', { name: `Abrir a ficha de ${BRASA}` }).click();
  await expect(doMestre.getByText('Bônus de afinidade: +6% de dano em habilidade conjunta e +8% nos multiplicadores')).toBeVisible();

  const divisao = doMestre.getByRole('region', { name: 'Divisão de status' });
  await expect(divisao.getByRole('group', { name: 'O que divide' })).toHaveCount(0);
  await divisao.getByRole('switch').click();
  await expect(divisao.getByRole('button', { pressed: true })).toHaveCount(8);
  await expect(divisao.getByRole('button', { name: 'Vida', exact: true })).toHaveAttribute('aria-pressed', 'false');
  // Começa em 0: ligada, ainda não divide nada, e o campo não reclama.
  const porcentagem = divisao.getByLabel('Porcentagem (1 a 100)');
  await expect(porcentagem).toHaveValue('0');
  await expect(divisao.getByRole('alert')).toHaveCount(0);
  await expect(divisao.getByRole('status')).toHaveText('Com 0%, este vínculo ainda não divide nada.');
  await porcentagem.fill('20');
  // As setas trocam o sentido, e o foco acompanha.
  await divisao.getByRole('radio', { name: 'Recebe' }).focus();
  await doMestre.keyboard.press('ArrowRight');
  await expect(divisao.getByRole('radio', { name: 'Dá' })).toBeFocused();
  await expect(divisao.getByRole('status')).toHaveText(
    `${TRAFAL} recebe de ${BRASA} 20% dos atributos base. Quem cede não perde nada.`,
  );
  // 20% de 212 = 42,4 → 42.
  await expect.poll(recebido).toEqual(
    Object.fromEntries(['FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR'].map((c) => [c, 42])),
  );

  // Porcentagem fora do intervalo: avisa e continua valendo a de antes.
  await porcentagem.fill('0');
  await expect(divisao.getByRole('alert')).toHaveText(
    'Use um número inteiro de 1 a 100. A divisão continua em 20%.',
  );
  await porcentagem.fill('25');
  await expect(divisao.getByRole('alert')).toHaveCount(0);
  await expect.poll(async () => (await recebido()).FOR).toBe(53);
  await porcentagem.fill('20');

  // Desmarcar tira só aquele. A Vida entra pelo máximo: 1.000 + 500 × 2 = 2.000 → 400.
  await divisao.getByRole('button', { name: 'DES', exact: true }).click();
  await divisao.getByRole('button', { name: 'Vida', exact: true }).click();
  await expect.poll(recebido).toEqual({ FOR: 42, CON: 42, AGI: 42, INT: 42, VON: 42, PER: 42, CAR: 42, hp: 400 });
  await semRolagem(doMestre);

  const daJogadora = await abrir(browser, DONA, { width: 390, height: 844 });
  const totais = daJogadora.locator('.atributo-total');
  await expect(totais).toHaveCount(7);
  await expect(totais.first()).toContainText('442');
  await expect(totais.first()).toContainText(`+42 de ${BRASA}`);
  await expect(totais.first().getByRole('img', { name: 'Familiar' })).toBeVisible();
  await semRolagem(daJogadora);

  // O cartão do vínculo, a regra da soma e a tabela.
  await daJogadora.getByRole('tab', { name: 'Familiares' }).click();
  await expect(
    daJogadora.getByText('Os bônus de afinidade de familiares diferentes não somam: no combate vale o de um só.'),
  ).toBeVisible();
  const ganhos = daJogadora.locator('.parcelas', { hasText: `O que ${TRAFAL} recebe de ${BRASA}` });
  await expect(ganhos).toContainText('+42 FOR');
  await expect(ganhos).toContainText('+400 Vida máx.');
  await expect(ganhos).not.toContainText('DES');
  await expect(ganhos).not.toContainText('Estamina');
  await daJogadora.getByText('Tabela do bônus de afinidade').click();
  await expect(daJogadora.getByRole('row', { name: '10 +7,5% +10%' })).toBeVisible();
  await expect(daJogadora.getByRole('row', { name: '1 nada nada' })).toBeVisible();
  await semRolagem(daJogadora);

  // Na ficha do familiar, a jogadora só lê.
  await daJogadora.getByRole('button', { name: `Abrir a ficha de ${BRASA}` }).click();
  await expect(daJogadora.getByText('Só o mestre muda a divisão.')).toBeVisible();
  await expect(daJogadora.getByRole('switch')).toHaveCount(0);
  await daJogadora.context().close();

  // Desligar tira tudo.
  await divisao.getByRole('switch').click();
  await expect.poll(recebido).toEqual({});
  await doMestre.context().close();
});

test('gaveta Cálculos: a divisão, o multiplicador com o bônus e o máximo em dia', async ({ browser }) => {
  await rest('rpc/salvar_divisao', 'POST', {
    p_familiar: id[BRASA],
    p_ligada: true,
    p_porcentagem: 20,
    p_sentido: 'da',
    p_alvos: ['FOR', 'CON', 'hp'],
  });
  const pagina = await abrir(browser, MESTRE, { width: 1280, height: 900 });
  await pagina.getByRole('tab', { name: 'Familiares' }).click();
  await pagina.getByLabel('Buscar por nome ou por quem está ligado').fill(BRASA);
  // Abrir a ficha de quem dá grava o máximo dela no vínculo.
  await pagina.getByRole('button', { name: `Abrir a ficha de ${BRASA}` }).click();
  await expect.poll(recebido).toEqual({ FOR: 42, CON: 42, hp: 400 });
  await pagina.context().close();

  const daTrafal = await abrir(browser, MESTRE, { width: 1280, height: 900 });
  await daTrafal.getByLabel('Buscar por nome').fill(TRAFAL);
  await daTrafal.getByRole('button', { name: new RegExp(TRAFAL) }).first().click();
  await daTrafal.getByRole('button', { name: 'Cálculos' }).click();
  await expect(conta(daTrafal, 'Divisão de status')).toContainText(`${TRAFAL} recebe de ${BRASA} 20% de FOR e CON`);
  await expect(conta(daTrafal, 'Divisão de status')).toContainText('= 442');
  await expect(conta(daTrafal, 'Bônus de afinidade')).toContainText('FOR ×702');
  // 1.000 + 500 × 4 (CON 400) + 400 recebidos: a CON recebida não entra.
  await expect(conta(daTrafal, 'Vida máxima')).toContainText('= 3.400');
  await expect(conta(daTrafal, 'Vida máxima')).toContainText('o resto vem de familiar');
  await expect(conta(daTrafal, 'Equipamento ativo')).toContainText('Nenhum equipamento ativo');
  await semRolagem(daTrafal);
  await daTrafal.context().close();
});

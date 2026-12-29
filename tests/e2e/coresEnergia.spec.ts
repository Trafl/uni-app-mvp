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

// Cores de energia do PC (F16.11) e do familiar (F17.10): três seletores com a
// galáxia mudando na hora.
// As jogadoras e os personagens são só deste arquivo, criados e apagados pelo mestre.

const MESTRE = 'unipolaris@gmail.com';
const DONA = 'e2e.cores.dona@exemplo.com';
const OUTRA = 'e2e.cores.outra@exemplo.com';
const SUFIXO = Date.now().toString(36);
const PC = `E2E Cores Um ${SUFIXO}`;
const PC_OUTRA = `E2E Cores Dois ${SUFIXO}`;
const NPC = `E2E Cores Npc ${SUFIXO}`;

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
  return JSON.parse(texto || '[]') as Record<string, unknown>[];
}

const gravadas = async (nome: string) =>
  (await rest(`ficha_sistema?personagem_id=eq.${id[nome]}&select=cor_nucleo,cor_bracos,cor_brilho`, 'GET'))[0];

async function limpar() {
  await apagarPersonagens('nome=like.E2E Cores *', mestre);
  await rest(`usuarios_autorizados?email=in.(${DONA},${OUTRA})`, 'DELETE');
}

async function abrir(browser: Browser, email: string, viewport = { width: 390, height: 844 }): Promise<Page> {
  const contexto = await browser.newContext({ viewport });
  await contexto.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    chaveSessao(),
    JSON.stringify(await sessaoLocal(email)),
  ]);
  const pagina = await contexto.newPage();
  await pagina.goto('/');
  return pagina;
}

async function painelEnergia(pagina: Page): Promise<Locator> {
  await expect(pagina.locator('.cabecalho-ficha__nome')).toBeVisible({ timeout: 20_000 });
  const expandir = pagina.getByRole('button', { name: /Expandir tudo/ });
  if (await expandir.count()) await expandir.click();
  const energia = pagina.locator('.bloco-energia');
  await expect(energia.locator('.orbitas-energia__grafico')).toBeVisible();
  return energia;
}

/** As sete cores que o navegador pinta de fato, já resolvidas. */
const cores = (energia: Locator) =>
  energia.locator('.orbitas-energia__grafico').evaluate((svg) =>
    ['centro', 'meio', 'borda', 'ponta', 'halo'].map(
      (parte) => getComputedStyle(svg.querySelector(`.galaxia__cor-${parte}`)!).stopColor,
    ).concat(['b', 'c'].map((tom) => getComputedStyle(svg.querySelector(`.galaxia__estrela--${tom}`)!).fill)),
  );
const giro = (energia: Locator) =>
  energia.locator('.galaxia__giro').evaluate((g) => getComputedStyle(g).animationDirection);

test.beforeEach(async () => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  mestre = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar();
  await rest('usuarios_autorizados', 'POST', [DONA, OUTRA].map((email) => ({ email, papel: 'jogador' })));
  await garantirUsuarioTeste(DONA);
  await garantirUsuarioTeste(OUTRA);
  const criados = await rest('personagens?select=id,nome', 'POST', [
    { tipo: 'PC', nome: PC, dono_email: DONA },
    { tipo: 'PC', nome: PC_OUTRA, dono_email: OUTRA },
    { tipo: 'NPC', nome: NPC, dono_email: null },
  ]);
  for (const personagem of criados) id[String(personagem.nome)] = String(personagem.id);
  await rest(`ficha_sistema?personagem_id=in.(${Object.values(id).join(',')})`, 'PATCH', {
    nivel_energetico: 3,
    categoria_energia: 'S',
  });
});

test.afterEach(async () => {
  if (mestre) await limpar();
});

test('cores de energia: escolher, ver na hora, salvar, reabrir e voltar ao padrão', async ({ browser }) => {
  const pagina = await abrir(browser, DONA);
  const energia = await painelEnergia(pagina);
  const desenho = energia.locator('.orbitas-energia__grafico');
  const salvar = energia.getByRole('button', { name: 'Salvar energia' });
  const nucleo = energia.getByLabel('Núcleo', { exact: true });
  const bracos = energia.getByLabel('Braços', { exact: true });
  const padrao = await cores(energia);
  const rotulo = await desenho.getAttribute('aria-label');
  await expect(desenho).not.toHaveAttribute('data-cores');

  // A prévia muda na hora; nada vai ao banco antes de salvar.
  await nucleo.fill('#00ff00');
  await expect(desenho).toHaveAttribute('data-cores', 'proprias');
  const previa = await cores(energia);
  expect(previa[1]).toBe('rgb(0, 255, 0)');
  // As outras duas cores continuam as que estavam na tela.
  expect(previa[2]).toBe(padrao[2]);
  expect(previa[4]).toBe(padrao[4]);
  await expect(energia.getByText('Prévia:')).toBeVisible();
  expect(await gravadas(PC)).toEqual({ cor_nucleo: null, cor_bracos: null, cor_brilho: null });

  // Cor escura demais: avisa, clareia o desenho e guarda o código escolhido.
  await bracos.fill('#000033');
  await expect(energia.getByText('A cor dos braços é escura demais')).toBeVisible();
  const comEscura = await cores(energia);
  expect(comEscura[2]).not.toBe('rgb(0, 0, 51)');
  await salvar.click();
  await expect(energia.getByText('Energia salva.')).toBeVisible();
  await expect(energia.getByText('Prévia:')).toHaveCount(0);
  expect(await gravadas(PC)).toMatchObject({ cor_nucleo: '#00ff00', cor_bracos: '#000033' });

  // Reabrir traz a mesma galáxia e o mesmo código.
  await pagina.reload();
  await painelEnergia(pagina);
  await expect(desenho).toHaveAttribute('data-cores', 'proprias');
  expect(await cores(energia)).toEqual(comEscura);
  await expect(bracos).toHaveValue('#000033');
  await expect(desenho).toHaveAttribute('aria-label', rotulo!);

  // Com cores próprias, a polaridade só inverte o giro.
  expect(await giro(energia)).toBe('reverse');
  await energia.getByLabel('Polaridade').fill('Positiva');
  await salvar.click();
  await expect(desenho).toHaveAttribute('data-polaridade', 'positiva');
  expect(await giro(energia)).toBe('normal');
  expect(await cores(energia)).toEqual(comEscura);

  // Modo sóbrio: a galáxia some, e a tela diz que as cores ficam guardadas.
  const nota = energia.getByText('No modo sóbrio a galáxia não aparece');
  await expect(nota).toBeHidden();
  await pagina.evaluate(() => document.documentElement.setAttribute('data-sobrio', 'true'));
  await expect(nota).toBeVisible();
  const exibicao = await desenho
    .locator('.orbitas-energia__galaxia')
    .evaluateAll((els) => els.map((e) => getComputedStyle(e).display));
  expect(new Set(exibicao)).toEqual(new Set(['none']));
  await pagina.evaluate(() => document.documentElement.removeAttribute('data-sobrio'));

  // Voltar ao padrão apaga as cores: a polaridade pinta de novo.
  await energia.getByRole('button', { name: 'Voltar ao padrão' }).click();
  await expect(desenho).not.toHaveAttribute('data-cores');
  expect(await cores(energia)).not.toEqual(comEscura);
  await salvar.click();
  await expect.poll(() => gravadas(PC)).toEqual({ cor_nucleo: null, cor_bracos: null, cor_brilho: null });
  await pagina.context().close();
});

test('cores de energia: cada PC com a sua galáxia; o mestre edita, e o NPC não tem seletores', async ({ browser }) => {
  const galaxias: string[][] = [];
  for (const [email, atalho, viewport] of [
    [DONA, 'Mar', { width: 820, height: 1180 }],
    [OUTRA, 'Vida', { width: 1280, height: 900 }],
  ] as const) {
    const pagina = await abrir(browser, email, viewport);
    const energia = await painelEnergia(pagina);
    await energia.getByRole('button', { name: atalho, exact: true }).click();
    await energia.getByRole('button', { name: 'Salvar energia' }).click();
    await expect(energia.getByText('Energia salva.')).toBeVisible();
    galaxias.push(await cores(energia));
    for (const largura of [390, 820, 1280]) {
      await pagina.setViewportSize({ width: largura, height: 900 });
      await energia.scrollIntoViewIfNeeded();
      expect(await pagina.evaluate(() => document.documentElement.scrollWidth), `${largura} px`).toBeLessThanOrEqual(largura);
    }
    await pagina.context().close();
  }
  expect(galaxias[0]).not.toEqual(galaxias[1]);

  const doMestre = await abrir(browser, MESTRE, { width: 1280, height: 900 });
  await doMestre.getByLabel('Buscar por nome').fill(PC);
  await doMestre.getByRole('button', { name: new RegExp(PC) }).click();
  let energia = await painelEnergia(doMestre);
  expect(await cores(energia)).toEqual(galaxias[0]);
  await energia.getByRole('button', { name: 'Sol', exact: true }).click();
  await energia.getByRole('button', { name: 'Salvar energia' }).click();
  await expect.poll(() => gravadas(PC)).toEqual({ cor_nucleo: '#FFD27A', cor_bracos: '#F5A623', cor_brilho: '#FFE7A8' });

  await doMestre.goto('/');
  await doMestre.getByRole('tab', { name: 'NPCs' }).click();
  await doMestre.getByLabel('Buscar por nome').fill(NPC);
  await doMestre.getByRole('button', { name: new RegExp(NPC) }).click();
  energia = await painelEnergia(doMestre);
  await expect(energia.getByRole('button', { name: 'Salvar energia' })).toBeVisible();
  await expect(energia.getByText('Cores do núcleo')).toHaveCount(0);
  await expect(energia.locator('.orbitas-energia__grafico')).not.toHaveAttribute('data-cores');
  await doMestre.context().close();
});

test('cores de energia: o mestre escolhe as do familiar, e a jogadora vê sem editar', async ({ browser }) => {
  await rest('rpc/ligar_familiar', 'POST', { p_personagem: id[NPC], p_vinculado_a: id[PC], p_afinidade: 5 });
  await rest(`ficha_sistema?personagem_id=eq.${id[PC]}`, 'PATCH', { cor_nucleo: '#E5486B' });

  const doMestre = await abrir(browser, MESTRE, { width: 1280, height: 900 });
  const abrirNaLista = async (pilula: string) => {
    await doMestre.goto('/');
    await doMestre.getByRole('tab', { name: pilula }).click();
    if (pilula === 'NPCs') {
      await doMestre.getByLabel('Buscar por nome').fill(NPC);
      await doMestre.getByRole('button', { name: new RegExp(NPC) }).click();
    } else {
      await doMestre.getByRole('button', { name: `Abrir a ficha de ${NPC}` }).click();
    }
    return painelEnergia(doMestre);
  };
  let energia = await abrirNaLista('Familiares');
  await expect(energia.getByText('Cores do núcleo')).toBeVisible();
  // As cores do personagem a quem ele está ligado não passam para ele.
  await expect(energia.locator('.orbitas-energia__grafico')).not.toHaveAttribute('data-cores');
  await energia.getByRole('button', { name: 'Mar', exact: true }).click();
  await energia.getByLabel('Núcleo', { exact: true }).fill('#00ff00');
  await energia.getByRole('button', { name: 'Salvar energia' }).click();
  await expect(energia.getByText('Energia salva.')).toBeVisible();
  const escolhidas = await cores(energia);
  expect(await gravadas(PC)).toMatchObject({ cor_nucleo: '#E5486B' });

  // Reabrir traz as mesmas.
  energia = await abrirNaLista('Familiares');
  await expect(energia.getByLabel('Núcleo', { exact: true })).toHaveValue('#00ff00');
  expect(await cores(energia)).toEqual(escolhidas);

  // Uma página por largura: mudar de largura com a ficha aberta remonta a tela.
  for (const width of [390, 820, 1280]) {
    const daDona = await abrir(browser, DONA, { width, height: 900 });
    await daDona.getByRole('tab', { name: 'Familiares' }).click();
    await daDona.getByRole('button', { name: `Abrir a ficha de ${NPC}` }).click();
    const leitura = daDona.locator('.ficha-npc-leitura__secao', { has: daDona.getByRole('heading', { name: 'Energia' }) });
    await expect(leitura.locator('.orbitas-energia__grafico')).toHaveAttribute('data-cores', 'proprias');
    expect(await cores(leitura)).toEqual(escolhidas);
    await expect(leitura.locator('input, select, button')).toHaveCount(0);
    expect(await daDona.evaluate(() => document.documentElement.scrollWidth), `${width} px`).toBeLessThanOrEqual(width);
    await daDona.context().close();
  }

  // Sem vínculo: sem seletores e no padrão, com as cores guardadas para ele.
  await rest('rpc/desfazer_vinculo', 'POST', { p_personagem: id[NPC] });
  energia = await abrirNaLista('NPCs');
  await expect(energia.getByRole('button', { name: 'Salvar energia' })).toBeVisible();
  await expect(energia.getByText('Cores do núcleo')).toHaveCount(0);
  await expect(energia.locator('.orbitas-energia__grafico')).not.toHaveAttribute('data-cores');
  await energia.getByRole('button', { name: 'Salvar energia' }).click();
  await expect(energia.getByText('Energia salva.')).toBeVisible();
  expect(await gravadas(NPC)).toMatchObject({ cor_nucleo: '#00ff00' });
  await doMestre.context().close();
});

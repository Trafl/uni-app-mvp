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

// Botão "Cálculos" (F17.7): a cola das contas, só para o mestre, que fica
// aberta enquanto ele edita. A jogadora, o PC e o NPC são só deste arquivo.

const MESTRE = 'unipolaris@gmail.com';
const DONA = 'e2e.calculos.dona@exemplo.com';
const SUFIXO = Date.now().toString(36);
const PC = `E2E Cálculos PC ${SUFIXO}`;
const NPC = `E2E Cálculos NPC ${SUFIXO}`;
const VIDA_PC = '1.200 de base + 200 × 9 níveis + 500 × 3 (CON 350) + 1.000 × 1 reset = 5.500';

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
  await apagarPersonagens('nome=like.E2E Cálculos *', mestre);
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

async function abrirFicha(pagina: Page, aba: 'PCs' | 'NPCs', nome: string) {
  await irPara(pagina, 'Fichas');
  await pagina.getByRole('tab', { name: aba, exact: true }).click();
  await pagina.getByRole('searchbox').first().fill(nome);
  await pagina.getByRole('button', { name: new RegExp(nome) }).first().click();
  await expect(pagina.getByRole('heading', { name: nome, level: 1 })).toBeVisible();
}

const botao = (pagina: Page) => pagina.getByRole('button', { name: 'Cálculos', exact: true });
const cola = (pagina: Page) => pagina.getByRole('complementary', { name: 'Cálculos' });
const conta = (pagina: Page, regra: string) => cola(pagina).getByRole('group', { name: `Nesta ficha: ${regra}` });

test.beforeEach(async () => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  mestre = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar();
  await rest('usuarios_autorizados', 'POST', [{ email: DONA, papel: 'jogador' }]);
  await garantirUsuarioTeste(DONA);
  const [pc] = await rest('personagens?select=id', 'POST', { tipo: 'PC', nome: PC, dono_email: DONA, ativo: true });
  await rest(`ficha_sistema?personagem_id=eq.${pc.id}`, 'PATCH', { nivel: 10, resets: 1 });
  await rest(`atributos_personagem?personagem_id=eq.${pc.id}&codigo=eq.CON`, 'PATCH', { valor: 350, dado: 'D8' });
  await rest('personagens?select=id', 'POST', { tipo: 'NPC', nome: NPC });
});

test.afterEach(async () => {
  if (mestre) await limpar();
});

test('cálculos: o mestre lê a regra e a conta, e edita com a gaveta aberta', async ({ browser }) => {
  const pagina = await abrir(browser, MESTRE, { width: 1366, height: 800 });
  await abrirFicha(pagina, 'PCs', PC);
  await expect(cola(pagina)).toHaveCount(0);
  await botao(pagina).click();
  await expect(cola(pagina)).toContainText('Vida base + 200 (Físico) ou 75 (Mágico) por nível acima do 1º');
  await expect(conta(pagina, 'Vida máxima')).toContainText(VIDA_PC);
  await expect(cola(pagina).getByRole('table', { name: 'Tipos de ação' })).toContainText('Defesa ou esquiva50');
  await expect(cola(pagina).getByRole('table', { name: 'Fator do Nível' })).toContainText('21.600%');
  await expect(cola(pagina).getByRole('table', { name: 'Recuperação de PM' })).toContainText('D81,5%');

  // A página continua em uso: o clique e a rolagem passam, e a conta acompanha.
  const nivel = pagina.getByLabel('Nível', { exact: true });
  await nivel.fill('11');
  await pagina.getByRole('button', { name: 'Salvar recursos' }).click();
  await expect(conta(pagina, 'Vida máxima')).toContainText('200 × 10 níveis');
  await expect(conta(pagina, 'Vida máxima')).toContainText('= 5.700');
  await pagina.getByRole('tab', { name: 'Habilidades' }).click();
  await expect(cola(pagina)).toBeVisible();
  await pagina.mouse.move(400, 600);
  await pagina.mouse.wheel(0, 500);
  await expect.poll(() => pagina.evaluate(() => window.scrollY)).toBeGreaterThan(0);

  // Esc fora da gaveta não fecha; dentro dela, fecha e devolve o foco.
  await pagina.getByRole('tab', { name: 'Resumo' }).click();
  await nivel.focus();
  await pagina.keyboard.press('Escape');
  await expect(cola(pagina)).toBeVisible();
  await cola(pagina).getByRole('button', { name: 'Fechar gaveta' }).focus();
  await pagina.keyboard.press('Escape');
  await expect(cola(pagina)).toHaveCount(0);
  await expect(botao(pagina)).toBeFocused();
  await expect(botao(pagina)).toHaveAttribute('aria-expanded', 'false');
  await pagina.context().close();
});

// Com a gaveta aberta o cabeçalho tem pouca largura: nenhuma peça cobre outra (F16.4).
for (const largura of [1024, 1280, 1440]) {
  test(`cálculos: a ${largura} px, a gaveta não deixa o cabeçalho sobreposto`, async ({ browser }) => {
    const pagina = await abrir(browser, MESTRE, { width: largura, height: 900 });
    await abrirFicha(pagina, 'PCs', PC);
    await expect(pagina.locator('.atributo-card').first()).toBeVisible();
    await botao(pagina).click();
    await expect(cola(pagina)).toBeVisible();
    const sobrepostos = () =>
      pagina.evaluate(() => {
        const pecas = Array.from(
          document.querySelectorAll<HTMLElement>(
            '.cabecalho-ficha :is(.cabecalho-ficha__retrato, .cabecalho-ficha__nome, .botao-calculos, .cabecalho-ficha__detalhes, .ficha-ameaca, .anel-recurso, .ajuste-rapido__seletor, .ajuste-rapido__form)',
          ),
        ).filter((el) => el.offsetWidth > 0);
        const pares: string[] = [];
        pecas.forEach((a, i) =>
          pecas.slice(i + 1).forEach((b) => {
            const x = a.getBoundingClientRect();
            const y = b.getBoundingClientRect();
            const largo = Math.min(x.right, y.right) - Math.max(x.left, y.left);
            const alto = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
            if (largo > 1 && alto > 1) pares.push(`${a.className} x ${b.className}`);
          }),
        );
        return pares;
      });
    await expect(pagina.locator('.cabecalho-ficha__retrato')).toBeVisible();
    expect(await sobrepostos()).toEqual([]);
    // E na faixa compacta, depois de rolar.
    await pagina.evaluate(() => window.scrollTo(0, 1200));
    await expect(pagina.locator('.ficha-completa__cabecalho--compacto')).toHaveCount(1);
    expect(await sobrepostos()).toEqual([]);
    await pagina.context().close();
  });
}

test('cálculos: no celular, NPC zerado mostra só a regra, sem rolar para o lado', async ({ browser }) => {
  const pagina = await abrir(browser, MESTRE, { width: 390, height: 844 });
  await abrirFicha(pagina, 'NPCs', NPC);
  await botao(pagina).click();
  await expect(cola(pagina)).toContainText('O maior entre INT + VON e 300', { ignoreCase: true });
  await expect(cola(pagina).getByRole('group', { name: /^Nesta ficha/ })).toHaveCount(0);
  expect(await pagina.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const conteudo = cola(pagina).locator('.gaveta__conteudo');
  expect(await conteudo.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);

  // Preenchido o nível, a conta aparece sem fechar a gaveta.
  await pagina.getByLabel('Nível', { exact: true }).fill('2');
  const salvar = pagina.getByRole('button', { name: 'Salvar recursos' });
  // O foco traz o botão para cima da gaveta, não para trás dela.
  await salvar.focus();
  const topoGaveta = (await cola(pagina).locator('.gaveta__container').boundingBox())!.y;
  await expect
    .poll(async () => {
      const caixa = (await salvar.boundingBox())!;
      return caixa.y + caixa.height;
    })
    .toBeLessThanOrEqual(topoGaveta);
  await salvar.click();
  await expect(conta(pagina, 'Vida máxima')).toContainText('1.200 de base + 200 × 1 nível');
  await pagina.context().close();
});

test('cálculos: o jogador não vê o botão', async ({ browser }) => {
  const pagina = await abrir(browser, DONA, { width: 1366, height: 800 });
  await expect(pagina.getByRole('heading', { name: PC, level: 1 })).toBeVisible();
  await expect(botao(pagina)).toHaveCount(0);
  await pagina.context().close();
});

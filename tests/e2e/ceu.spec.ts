import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, garantirPcAtivo, sessaoLocal } from './supabaseLocal';
import { irPara } from './navegacao';

// Céu, planetas e cenas por aba e por era (F16.7). As cenas de verdade vêm depois,
// da IA: aqui entra a arte de marcação dos modelos, só na memória do teste
// (window.__cenasDeTeste, que não existe no build de produção).

const JOGADOR = envLocal('UNI_EMAIL');
const MESTRE = 'unipolaris@gmail.com';
const ARTE = join(process.cwd(), 'design', 'modelos', 'arte');
const LARGURAS = [390, 820, 1280];
const ABAS = {
  jogador: ['Ficha', 'Itens', 'Conhecimentos', 'Chat', 'Relações', 'Anotações', 'Personagens', 'Sistema'],
  mestre: ['Fichas', 'Lore', 'Chat', 'Guia', 'Armazém', 'Sistema'],
};
type Papel = keyof typeof ABAS;

async function abrir(page: Page, papel: Papel, era: 'medieval' | 'cosmico', largura: number) {
  const email = papel === 'mestre' ? MESTRE : JOGADOR!;
  if (papel === 'jogador') await garantirPcAtivo(email, 'PC de teste E2E');
  const sessao = await sessaoLocal(email);
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(sessao)],
  );
  // A era vem trocada só na resposta: nada é gravado.
  await page.route('**/rest/v1/preferencias_usuario*', (rota) =>
    rota.request().method() === 'GET' && rota.request().url().includes('modo_sobrio')
      ? rota.fulfill({ json: { era, modo_sobrio: false } })
      : rota.continue(),
  );
  await page.setViewportSize({ width: largura, height: 900 });
  await page.goto('/');
  await expect(page.locator('.shell')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('html')).toHaveAttribute('data-era', era);
}

/** Põe uma cena de teste em cada nome dado e devolve os pedidos de imagem, em ordem. */
async function comCenas(page: Page, nomes: string[]): Promise<string[]> {
  const pedidos: string[] = [];
  await page.addInitScript((lista) => {
    window.__cenasDeTeste = Object.fromEntries(lista.map((nome) => [nome, `/cena-teste/${nome}.png`]));
  }, nomes);
  await page.route('**/cena-teste/*', (rota) => {
    const nome = rota.request().url().split('/').pop()!;
    pedidos.push(nome.replace('.png', ''));
    return rota.fulfill({ path: join(ARTE, nome.includes('-topo') ? 'cena-itens.png' : 'canto-itens.png') });
  });
  return pedidos;
}

const rolagemLateral = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

// Textos da aba que cruzam um planeta sem um painel quase opaco no meio.
function textosSobreAstros(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const visiveis = (seletor: string) =>
      Array.from(document.querySelectorAll(seletor), (el) => el.getBoundingClientRect()).filter((r) => r.width > 0);
    // O que passa da faixa é cortado por ela.
    const astros = Array.from(document.querySelectorAll('.astro')).flatMap((el) => {
      const r = el.getBoundingClientRect();
      const p = el.parentElement!.getBoundingClientRect();
      const caixa = {
        x0: Math.max(r.left, p.left), x1: Math.min(r.right, p.right),
        y0: Math.max(r.top, p.top), y1: Math.min(r.bottom, p.bottom),
      };
      return caixa.x1 > caixa.x0 && caixa.y1 > caixa.y0 ? [caixa] : [];
    });
    if (!visiveis('.astro').length) return ['nenhum planeta na tela'];
    const semArte = Array.from(document.querySelectorAll('.astro')).filter(
      (el) => !getComputedStyle(el).backgroundImage.includes('url('),
    );
    if (semArte.length) return semArte.map((el) => `sem imagem: ${el.className}`);
    const comPainel = (no: Element | null): boolean => {
      for (let el = no; el && !el.matches('.shell__main'); el = el.parentElement) {
        const { backgroundColor, backgroundImage } = getComputedStyle(el);
        const alfa = /rgba\(.*, ([\d.]+)\)/.exec(backgroundColor)?.[1];
        if (backgroundImage.includes('gradient') || (alfa === undefined ? backgroundColor !== 'transparent' : +alfa >= 0.7)) return true;
      }
      return false;
    };
    const achados: string[] = [];
    const textos = document.createTreeWalker(document.querySelector('.shell__main')!, NodeFilter.SHOW_TEXT);
    while (textos.nextNode()) {
      const no = textos.currentNode;
      if (!no.textContent!.trim() || comPainel(no.parentElement)) continue;
      const faixa = document.createRange();
      faixa.selectNodeContents(no);
      for (const r of faixa.getClientRects()) {
        if (r.width < 2) continue;
        if (astros.some((a) => r.left < a.x1 && r.right > a.x0 && r.top < a.y1 && r.bottom > a.y0)) {
          achados.push(no.textContent!.trim().slice(0, 40));
        }
      }
    }
    return achados;
  });
}

// Menor contraste de cada texto solto contra o pixel mais claro atrás dele. As
// estrelas saem da conta: são pontos de 2 px. Ficam a nebulosa e a arte.
async function piorContraste(page: Page, seletor: string): Promise<{ texto: string; razao: number }[]> {
  await page.addStyleTag({ content: '.ceu > *, .ceu::before, .ceu::after { visibility: hidden !important; }' });
  const alvos = await page.locator(seletor).evaluateAll((els) =>
    els.flatMap((el) => {
      const faixa = document.createRange();
      faixa.selectNodeContents(el);
      const r = faixa.getBoundingClientRect();
      const cor = getComputedStyle(el).color.match(/\d+/g)!.slice(0, 3).map(Number);
      return r.width > 0 ? [{ texto: el.textContent!.trim(), x: r.x, y: r.y, l: r.width, a: r.height, cor }] : [];
    }),
  );
  await page.addStyleTag({ content: '.shell__main * { color: transparent !important; text-shadow: none !important; } .shell__main svg { visibility: hidden; }' });
  await page.waitForTimeout(350);
  const foto = (await page.screenshot()).toString('base64');
  return page.evaluate(
    async ({ foto: base64, alvos: lista }) => {
      const imagem = new Image();
      imagem.src = `data:image/png;base64,${base64}`;
      await imagem.decode();
      const ctx = Object.assign(document.createElement('canvas'), {
        width: imagem.width,
        height: imagem.height,
      }).getContext('2d')!;
      ctx.drawImage(imagem, 0, 0);
      const luz = (cor: ArrayLike<number>) => {
        const [r, g, b] = [0, 1, 2].map((i) => {
          const c = cor[i] / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return lista.map(({ texto, x, y, l, a, cor }) => {
        const { data } = ctx.getImageData(x, y, l, a);
        let clara = 0;
        for (let i = 0; i < data.length; i += 4) clara = Math.max(clara, luz(data.subarray(i, i + 3)));
        return { texto, razao: (luz(cor) + 0.05) / (clara + 0.05) };
      });
    },
    { foto, alvos },
  );
}

test.describe('com sessão', () => {
  test.beforeEach(() => {
    test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');
  });

  for (const papel of ['jogador', 'mestre'] as const) {
    test(`era cósmica, ${papel}: planetas na borda de toda aba, nunca atrás de texto`, async ({ page }) => {
      test.setTimeout(120_000);
      await abrir(page, papel, 'cosmico', LARGURAS[0]);
      for (const largura of [...LARGURAS, 1920]) {
        await page.setViewportSize({ width: largura, height: 900 });
        for (const aba of ABAS[papel]) {
          await irPara(page, aba);
          await expect(page.locator('.astro--anel')).toBeVisible();
          // O céu chega depois e não pode apagar a imagem dos planetas.
          await expect(page.locator('.ceu')).toBeAttached();
          // Espera os dados: o texto da lista é o que pode cruzar um planeta.
          await expect(page.getByText(/^Carregando/)).toHaveCount(0);
          expect(await textosSobreAstros(page), `${aba} a ${largura} px`).toEqual([]);
          expect(await rolagemLateral(page), `${aba} a ${largura} px`).toBeLessThanOrEqual(0);
        }
      }
    });
  }

  test('era medieval sem cena: só o céu, e nada desce', async ({ page }) => {
    await abrir(page, 'jogador', 'medieval', 390);
    await irPara(page, 'Sistema');
    await expect(page.locator('.ceu')).toBeAttached();
    await expect(page.locator('.faixa-aba, .fim-aba, .astro')).toHaveCount(0);
    await expect(page.locator('.shell__main--faixa')).toHaveCount(0);
  });

  test('cena: a certa para a aba e a era, só quando a aba abre, e nada no modo sóbrio', async ({ page }) => {
    const pedidos = await comCenas(page, [
      'itens-medieval-topo', 'itens-medieval-canto', 'itens-cosmico-topo', 'relacoes-medieval-topo',
    ]);
    await abrir(page, 'jogador', 'medieval', 1280);
    await expect(page.locator('.atributo-card').first()).toBeVisible({ timeout: 30_000 });
    expect(pedidos).toEqual([]);
    const faixa = page.locator('.faixa-aba__cena');
    const html = page.locator('html');

    await irPara(page, 'Itens');
    await expect(faixa).toHaveCSS('background-image', /itens-medieval-topo/);
    await expect(page.locator('.fim-aba__cena')).toHaveCSS('background-image', /itens-medieval-canto/);
    expect([...new Set(pedidos)].sort()).toEqual(['itens-medieval-canto', 'itens-medieval-topo']);

    // Na era cósmica entra a cena dela, e os planetas dão o lugar.
    await html.evaluate((el) => el.setAttribute('data-era', 'cosmico'));
    await expect(faixa).toHaveCSS('background-image', /itens-cosmico-topo/);
    await expect(page.locator('.astro')).toHaveCount(0);
    // Era sem cena usa a da outra; aba sem nenhuma volta aos planetas.
    await irPara(page, 'Relações');
    await expect(faixa).toHaveCSS('background-image', /relacoes-medieval-topo/);
    await irPara(page, 'Anotações');
    await expect(faixa).toHaveCount(0);
    await expect(page.locator('.astro--anel')).toBeVisible();

    // Sóbrio: fundo liso, sem céu, cena nem espaço reservado.
    await irPara(page, 'Itens');
    await html.evaluate((el) => el.setAttribute('data-sobrio', 'true'));
    await expect(page.locator('.faixa-aba, .fim-aba, .shell__main--faixa')).toHaveCount(0);
    await expect(page.locator('.ceu')).toBeHidden();
  });

  for (const largura of LARGURAS) {
    test(`cena a ${largura} px: título legível sobre o pior trecho e sem rolagem lateral`, async ({ page }) => {
      await comCenas(
        page,
        ['itens', 'conhecimentos', 'chat', 'relacoes', 'anotacoes', 'personagens', 'armazem', 'lore'].flatMap((n) => [
          `${n}-medieval-topo`,
          `${n}-medieval-canto`,
        ]),
      );
      const papel = largura === 820 ? 'mestre' : 'jogador';
      await abrir(page, papel, 'medieval', largura);
      for (const aba of ABAS[papel].filter((a) => !['Ficha', 'Fichas', 'Sistema'].includes(a))) {
        await irPara(page, aba);
        await expect(page.locator('.faixa-aba__cena')).toBeVisible();
        await expect(page.getByText(/^Carregando/)).toHaveCount(0);
        expect(await rolagemLateral(page), aba).toBeLessThanOrEqual(0);
        const medidas = await piorContraste(page, '.shell__main h2, .shell__main section > p');
        expect(medidas.length, aba).toBeGreaterThan(0);
        for (const { texto, razao } of medidas) expect(razao, `${aba}: ${texto}`).toBeGreaterThanOrEqual(4.5);
        // O teste esconde os textos: recarrega para a próxima aba.
        await page.reload();
        await expect(page.locator('.shell')).toBeVisible({ timeout: 30_000 });
      }
    });
  }
});

test('entrada: céu com a espiral e o clarão; "reduzir movimento" para tudo', async ({ page }) => {
  const animacoes = () =>
    page.locator('.ceu').evaluate((el) => el.getAnimations({ subtree: true }).map((a) => (a as CSSAnimation).animationName).sort());
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.locator('.astro--espiral')).toBeVisible();
  await expect(page.locator('.astro--clarao')).toBeVisible();
  await expect(page.locator('.astro--espiral')).toHaveCSS('background-image', /url\(/);
  expect(await animacoes()).toEqual(['ceu-cadente', 'ceu-cintila', 'ceu-cintila']);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(animacoes).toEqual([]);
  await expect(page.locator('.ceu__cadente')).toBeHidden();

  for (const largura of LARGURAS) {
    await page.setViewportSize({ width: largura, height: 844 });
    expect(await rolagemLateral(page)).toBeLessThanOrEqual(0);
    const espiral = (await page.locator('.astro--espiral').boundingBox())!;
    const painel = (await page.locator('.tela-login__painel').boundingBox())!;
    expect(painel.y).toBeGreaterThan(espiral.y + espiral.height - 1);
  }
});

test('entrada: se o céu não baixar, o app continua, com o fundo liso', async ({ page }) => {
  await page.route('**/assets/Ceu-*', (rota) => rota.abort());
  const falha = page.waitForEvent('requestfailed', (r) => r.url().includes('/assets/Ceu-'));
  await page.goto('/');
  await falha;
  await page.waitForTimeout(300);
  await expect(page.getByRole('button', { name: 'Entrar com Google' })).toBeVisible();
  await expect(page.locator('.ceu')).toHaveCount(0);
});

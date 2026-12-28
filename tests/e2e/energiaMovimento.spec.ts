import { expect, test, type Page } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, garantirPcAtivo, headersRest, sessaoLocal } from './supabaseLocal';

// Energia em movimento (F16.5): planetas, galáxia, núcleo e traço de luz se
// movem; o planeta novo entra com brilho; tudo para com "reduzir movimento" e
// no modo sóbrio. Os valores originais da ficha voltam no fim.

const JOGADOR = envLocal('UNI_EMAIL');
const CAMPOS = 'nivel_energetico,categoria_energia,polaridade';
type Energia = { nivel_energetico: number; categoria_energia: string; polaridade: string };

/** Animação de cada parte que se move: nome, duração e sentido. */
const movimento = (page: Page) =>
  page.locator('.bloco-energia .orbitas-energia__grafico').evaluate((svg) => {
    const ler = (classe: string) =>
      Array.from(svg.querySelectorAll(classe), (e) => {
        const { animationName, animationDuration, animationDirection } = getComputedStyle(e);
        return `${animationName} ${animationDuration} ${animationDirection}`;
      });
    return {
      planetas: ler('.orbitas-energia__volta'),
      galaxia: ler('.galaxia__giro'),
      nucleo: ler('.galaxia__brilho'),
      rastros: ler('.orbitas-energia__rastro').length,
      rastrosVisiveis: Array.from(svg.querySelectorAll('.orbitas-energia__rastro')).filter(
        (e) => getComputedStyle(e).display !== 'none',
      ).length,
      paradas: Array.from(svg.querySelectorAll('*')).every((e) => getComputedStyle(e).animationName === 'none'),
    };
  });

test('energia: planetas e galáxia em movimento, e parados quando pedido', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

  const pc = await garantirPcAtivo(JOGADOR!, 'PC de teste E2E');
  const sessao = await sessaoLocal(JOGADOR!);
  const headers = headersRest(String(sessao.access_token));
  const ficha = `${SUPABASE_URL}/rest/v1/ficha_sistema?personagem_id=eq.${pc}`;
  const [original] = (await (await fetch(`${ficha}&select=${CAMPOS}`, { headers })).json()) as Energia[];
  const gravar = async (valores: Partial<Energia>) => {
    const resposta = await fetch(ficha, { method: 'PATCH', headers, body: JSON.stringify(valores) });
    expect(resposta.ok, await resposta.text()).toBe(true);
  };

  await page.addInitScript(
    ([chave, valor]) => {
      window.localStorage.setItem(chave, valor);
      // Conta os planetas que entram com brilho.
      const janela = window as unknown as { brilhos: number };
      janela.brilhos = 0;
      document.addEventListener('animationstart', (e) => {
        if (e.animationName === 'energia-entrar') janela.brilhos += 1;
      });
    },
    [chaveSessao(), JSON.stringify(sessao)],
  );
  const brilhos = () => page.evaluate(() => (window as unknown as { brilhos: number }).brilhos);

  try {
    await gravar({ nivel_energetico: 3, categoria_energia: 'S', polaridade: 'Positiva' });
    await page.goto('/');
    await expect(page.locator('.cabecalho-ficha__nome')).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: /Expandir tudo/ }).click();

    const energia = page.locator('.bloco-energia');
    const desenho = energia.locator('.orbitas-energia__grafico');
    const campo = (rotulo: RegExp) => energia.locator('label', { has: page.locator('span', { hasText: rotulo }) });
    const salvar = energia.getByRole('button', { name: 'Salvar energia' });
    await expect(desenho.locator('.orbitas-energia__planeta')).toHaveCount(3);

    // Cada planeta no seu tempo; positiva no horário.
    expect(await movimento(page)).toEqual({
      planetas: ['20s', '32s', '48s'].map((t) => `energia-girar ${t} normal`),
      galaxia: ['energia-girar 75s normal'],
      nucleo: ['energia-respirar 5s normal'],
      rastros: 3,
      rastrosVisiveis: 3,
      paradas: false,
    });

    // O planeta sai mesmo do lugar, sem sair da órbita.
    const angulo = () =>
      desenho.locator('.orbitas-energia__volta').first().evaluate((g) => {
        const m = new DOMMatrix(getComputedStyle(g).transform);
        return (Math.atan2(m.b, m.a) * 180) / Math.PI;
      });
    const partida = await angulo();
    await expect.poll(async () => Math.abs((await angulo()) - partida)).toBeGreaterThan(5);

    // Abrir a ficha não faz ninguém brilhar; subir dois níveis, só os dois novos.
    expect(await brilhos()).toBe(0);
    await campo(/^Nível energético/).locator('input').fill('5');
    await salvar.click();
    await expect(desenho.locator('.orbitas-energia__planeta')).toHaveCount(5);
    await expect(desenho).toHaveAttribute('aria-label', 'Nível energético 5 de 5, categoria S');
    await expect.poll(brilhos).toBe(2);
    await expect(desenho.locator('.orbitas-energia__planeta--novo')).toHaveCount(0);

    // Negativa: tudo no sentido contrário. Mudar a polaridade não faz brilhar.
    await campo(/^Polaridade$/).locator('input').fill('negativa');
    await salvar.click();
    await expect(desenho).toHaveAttribute('data-polaridade', 'negativa');
    const negativa = await movimento(page);
    expect(negativa.planetas).toEqual(['20s', '32s', '48s', '70s', '100s'].map((t) => `energia-girar ${t} reverse`));
    expect(negativa.galaxia).toEqual(['energia-girar 75s reverse']);
    expect(await brilhos()).toBe(2);

    // Modo sóbrio e "reduzir movimento": tudo parado, sem o traço de luz.
    await page.evaluate(() => document.documentElement.setAttribute('data-sobrio', 'true'));
    expect(await movimento(page)).toMatchObject({ paradas: true, rastrosVisiveis: 0 });
    await page.evaluate(() => document.documentElement.removeAttribute('data-sobrio'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await movimento(page)).toMatchObject({ paradas: true, rastrosVisiveis: 0 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    // 390 px: sem rolagem lateral, com tudo em movimento.
    await page.setViewportSize({ width: 390, height: 844 });
    await desenho.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  } finally {
    if (original) await fetch(ficha, { method: 'PATCH', headers, body: JSON.stringify(original) });
  }
});

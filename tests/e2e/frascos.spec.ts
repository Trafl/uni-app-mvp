import { expect, test, type Page } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, garantirPcAtivo, headersRest, sessaoLocal } from './supabaseLocal';

// Vida, Estamina e PM como líquido, no anel (F16.6): nível certo, onda e marca
// do nível anterior, parados com "reduzir movimento" e no modo sóbrio, a 390 px
// e na faixa compacta. Os valores da ficha voltam no fim.

const JOGADOR = envLocal('UNI_EMAIL');
type Atuais = { hp_atual: number | null; estamina_atual: number | null; pm_atual: number | null };

const barra = (page: Page, recurso: string) =>
  page.locator('.cabecalho-ficha').getByRole('progressbar', { name: `${recurso} atual`, exact: true });

/** Altura do líquido ou da marca, no desenho de 86 px (menor = mais alto). */
const altura = (page: Page, recurso: string, parte: 'nivel' | 'antes') =>
  barra(page, recurso)
    .locator(`.anel-recurso__${parte}`)
    .evaluate((g) => new DOMMatrix(getComputedStyle(g).transform).f);

const movimento = (page: Page) =>
  barra(page, 'Vida').evaluate((anel) => {
    const estilo = (classe: string) => getComputedStyle(anel.querySelector(classe)!);
    return {
      ondas: Array.from(anel.querySelectorAll('.anel-recurso__onda'), (o) => getComputedStyle(o).animationName),
      nivel: estilo('.anel-recurso__nivel').transitionDuration,
      antes: estilo('.anel-recurso__antes').transitionDuration,
    };
  });

const PARADO = { ondas: ['none', 'none'], nivel: '0s', antes: '0s' };

test('frascos: nível, movimento e telas', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

  const pc = await garantirPcAtivo(JOGADOR!, 'PC de teste E2E');
  const sessao = await sessaoLocal(JOGADOR!);
  const headers = headersRest(String(sessao.access_token));
  const ficha = `${SUPABASE_URL}/rest/v1/ficha_sistema?personagem_id=eq.${pc}`;
  const [original] = (await (
    await fetch(`${ficha}&select=hp_atual,estamina_atual,pm_atual`, { headers })
  ).json()) as Atuais[];
  const gravar = async (valores: Partial<Atuais>) => {
    const resposta = await fetch(ficha, { method: 'PATCH', headers, body: JSON.stringify(valores) });
    expect(resposta.ok, await resposta.text()).toBe(true);
  };

  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(sessao)],
  );

  try {
    // Vazio, acima do máximo e no máximo.
    await gravar({ hp_atual: 0, estamina_atual: 9_999_999, pm_atual: null });
    await page.goto('/');
    await expect(barra(page, 'Vida')).toBeVisible({ timeout: 20_000 });
    expect(await altura(page, 'Vida', 'nivel')).toBeCloseTo(81, 1);
    expect(await altura(page, 'Estamina', 'nivel')).toBeCloseTo(2, 1);
    expect(await altura(page, 'PM', 'nivel')).toBeCloseTo(2, 1);
    await expect(barra(page, 'Estamina')).toHaveText('100%');

    // Cada frasco tem o próprio recorte.
    const recortes = await page.locator('.anel-recurso clipPath').evaluateAll((els) => els.map((e) => e.id));
    expect(recortes.length).toBeGreaterThanOrEqual(3);
    expect(new Set(recortes).size).toBe(recortes.length);

    // As duas ondas andam, em velocidades diferentes.
    expect((await movimento(page)).ondas).toEqual(['anel-recurso-onda', 'anel-recurso-onda']);
    const tempos = await barra(page, 'Vida')
      .locator('.anel-recurso__onda')
      .evaluateAll((els) => els.map((e) => getComputedStyle(e).animationDuration));
    expect(new Set(tempos).size).toBe(2);

    // Perder metade da Estamina: o líquido desce e a marca fica no alto, depois desce também.
    const maximo = Number(await barra(page, 'Estamina').getAttribute('aria-valuemax'));
    const metade = Math.round(maximo / 2);
    await page.getByRole('group', { name: 'Escolher recurso' }).getByRole('button', { name: 'Estamina' }).click();
    const valor = page.getByLabel('Valor a adicionar ou subtrair');
    await valor.fill(String(metade));
    // Mede na própria página: a primeira vez em que o líquido chega embaixo.
    const marcaNaChegada = barra(page, 'Estamina').evaluate(
      (anel) =>
        new Promise<number>((resolver) => {
          const y = (classe: string) =>
            new DOMMatrix(getComputedStyle(anel.querySelector(classe)!).transform).f;
          const olhar = () => {
            if (y('.anel-recurso__nivel') > 40) resolver(y('.anel-recurso__antes'));
            else requestAnimationFrame(olhar);
          };
          olhar();
        }),
    );
    await page.getByRole('button', { name: `Subtrair ${metade} de Estamina` }).click();
    expect(await marcaNaChegada).toBeLessThan(10);
    await expect.poll(() => altura(page, 'Estamina', 'nivel')).toBeCloseTo(41.5, 0);
    await expect.poll(() => altura(page, 'Estamina', 'antes')).toBeCloseTo(45.5, 0);
    await expect(barra(page, 'Estamina')).toHaveText('50%');

    // Abaixo de zero: vazio, com a borda em alerta.
    await valor.fill(String(maximo));
    await page.getByRole('button', { name: `Subtrair ${maximo} de Estamina` }).click();
    await expect(page.locator('.cabecalho-ficha .anel-recurso--estamina')).toHaveClass(/anel-recurso--alerta/);
    await expect(barra(page, 'Estamina')).toHaveAttribute('aria-valuenow', String(maximo - metade - maximo));
    await expect.poll(() => altura(page, 'Estamina', 'nivel')).toBeCloseTo(81, 1);

    // Modo sóbrio e "reduzir movimento": tudo parado.
    await page.evaluate(() => document.documentElement.setAttribute('data-sobrio', 'true'));
    expect(await movimento(page)).toEqual(PARADO);
    await page.evaluate(() => document.documentElement.removeAttribute('data-sobrio'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await movimento(page)).toEqual(PARADO);

    // Tablet e computador: o cartão tem a largura do conteúdo, sem cobrir o nome.
    // No computador, o frasco cresce para 129 px, como no modelo (F16.4).
    for (const [width, height, lado] of [[820, 1180, 86], [1280, 800, 129]] as const) {
      await page.setViewportSize({ width, height });
      expect((await barra(page, 'Vida').boundingBox())!.width).toBeCloseTo(lado, 0);
      expect((await page.locator('.cabecalho-ficha .anel-recurso--hp').boundingBox())!.width).toBeLessThan(170);
    }

    // 390 px: sem rolagem lateral, e a faixa compacta mostra os três frascos.
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.getByRole('button', { name: /Expandir tudo/ }).click();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.locator('.ficha-completa__cabecalho--compacto')).toBeVisible();
    for (const recurso of ['Vida', 'Estamina', 'PM']) {
      const caixa = (await barra(page, recurso).boundingBox())!;
      expect(caixa.width).toBeCloseTo(43, 0);
      expect(caixa.height).toBeCloseTo(43, 0);
      expect(caixa.x + caixa.width).toBeLessThanOrEqual(390);
    }
  } finally {
    if (original) await fetch(ficha, { method: 'PATCH', headers, body: JSON.stringify(original) });
  }
});

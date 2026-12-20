import { expect, test } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, headersRest, sessaoLocal } from './supabaseLocal';

// Galáxia da energia (F16.1): a categoria desenha a galáxia por trás das
// órbitas e a polaridade muda as cores. Some no modo sóbrio e não gira com
// "reduzir movimento". Os valores originais da ficha voltam no fim.

const JOGADOR = envLocal('UNI_EMAIL');

test('energia: galáxia pela categoria e pela polaridade', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

  const sessao = await sessaoLocal(JOGADOR!);
  const headers = headersRest(String(sessao.access_token));
  const pc = (
    (await (
      await fetch(
        `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(JOGADOR!)}&tipo=eq.PC&ativo=eq.true&select=id`,
        { headers },
      )
    ).json()) as { id: string }[]
  )[0];
  test.skip(!pc, 'Jogador sem PC ativo.');
  const original = (
    (await (
      await fetch(`${SUPABASE_URL}/rest/v1/ficha_sistema?personagem_id=eq.${pc.id}&select=categoria_energia,polaridade`, {
        headers,
      })
    ).json()) as { categoria_energia: string; polaridade: string }[]
  )[0];

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(sessao)],
  );

  try {
    await page.goto('/');
    await expect(page.locator('.cabecalho-ficha__nome')).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: /Expandir tudo/ }).click();

    const energia = page.locator('.bloco-energia');
    const desenho = energia.locator('.orbitas-energia__grafico');
    // O desenho também tem "categoria" no texto acessível: o campo vem pelo rótulo.
    const campo = (rotulo: string) =>
      energia.locator('label', { has: page.locator('span', { hasText: new RegExp('^' + rotulo + '$') }) });
    const categoria = campo('Categoria').locator('select');
    const polaridade = campo('Polaridade').locator('input');
    const salvar = energia.getByRole('button', { name: 'Salvar energia' });

    // Categoria S com polaridade positiva: galáxia inteira, dourada.
    await categoria.selectOption('S');
    await polaridade.fill('Positiva');
    await salvar.click();
    await expect(energia.getByText('Energia salva.')).toBeVisible();
    await expect(desenho).toHaveAttribute('data-estagio', '4');
    await expect(desenho).toHaveAttribute('data-polaridade', 'positiva');
    await expect(desenho.locator('.galaxia__halo')).toHaveCount(1);
    // O texto acessível continua o de antes.
    await expect(desenho).toHaveAttribute('aria-label', /Nível energético \d de 5, categoria S/);

    // "Reduzir movimento": os braços ficam parados.
    const animacao = await desenho.locator('.galaxia__giro').evaluate((g) => getComputedStyle(g).animationName);
    expect(animacao).toBe('none');

    // Modo sóbrio: a galáxia some.
    await page.evaluate(() => document.documentElement.setAttribute('data-sobrio', 'true'));
    // (o Playwright não acha "escondido" um <g> de SVG com display: none; vale o estilo calculado)
    const exibicao = await desenho
      .locator('.orbitas-energia__galaxia')
      .evaluateAll((els) => els.map((e) => getComputedStyle(e).display));
    expect(exibicao.length).toBeGreaterThan(0);
    expect(exibicao.every((d) => d === 'none')).toBe(true);
    await page.evaluate(() => document.documentElement.removeAttribute('data-sobrio'));

    // Negativa e categoria D: sem galáxia, só as órbitas.
    await categoria.selectOption('D');
    await polaridade.fill('negativa');
    await salvar.click();
    await expect(desenho).toHaveAttribute('data-estagio', '0');
    await expect(desenho).toHaveAttribute('data-polaridade', 'negativa');
    await expect(desenho.locator('.orbitas-energia__galaxia')).toHaveCount(0);

    // Sem rolagem lateral a 390 px com a galáxia inteira.
    await page.setViewportSize({ width: 390, height: 844 });
    await categoria.selectOption('S');
    await salvar.click();
    await expect(desenho).toHaveAttribute('data-estagio', '4');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  } finally {
    if (original) {
      await fetch(`${SUPABASE_URL}/rest/v1/ficha_sistema?personagem_id=eq.${pc.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(original),
      });
    }
  }
});

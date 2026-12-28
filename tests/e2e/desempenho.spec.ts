import { expect, test, type Page } from '@playwright/test';
import { chaveSessao, envLocal, sessaoLocal } from './supabaseLocal';

// UI.10 — desempenho no celular (spec de interface, seção de desempenho):
// LCP de até 2,5 s em 4G intermediário. Perfil usado: o móvel padrão do
// Lighthouse (150 ms de latência, 1,6 Mbps de download, 750 kbps de upload e
// CPU 4× mais lenta), sobre o build de produção e com cache vazio.

const LIMITE_LCP_MS = 2500;
const EMAIL_JOGADOR = envLocal('UNI_EMAIL');

async function emularCelular4g(page: Page, { cacheVazio = true } = {}) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: cacheVazio });
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
}

// Último candidato a LCP depois que a tela estabiliza.
async function medirLcp(page: Page): Promise<number> {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(1000);
  return page.evaluate(
    () =>
      new Promise<number>((resolver, rejeitar) => {
        let ultimo = 0;
        new PerformanceObserver((lista) => {
          for (const entrada of lista.getEntries()) {
            // Fundo não é conteúdo (F16.7): se o céu for o maior, a medida não vale.
            const { element } = entrada as PerformanceEntry & { element?: Element | null };
            if (element?.closest('.ceu, .faixa-aba, .fim-aba')) return rejeitar(new Error('O LCP mediu o fundo.'));
            ultimo = entrada.startTime;
          }
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        setTimeout(() => resolver(ultimo), 200);
      }),
  );
}

test.describe('desempenho no celular (4G, CPU 4×)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Emulação de rede e CPU só no Chromium.');

  test('login: LCP até 2,5 s', async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await emularCelular4g(page);
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Entrar com Google' })).toBeVisible({ timeout: 30_000 });
    const lcp = await medirLcp(page);
    test.info().annotations.push({ type: 'LCP login (ms)', description: String(Math.round(lcp)) });
    console.log(`LCP login: ${Math.round(lcp)} ms`);
    expect(lcp).toBeGreaterThan(0);
    expect(lcp).toBeLessThanOrEqual(LIMITE_LCP_MS);
  });

  // Quem tem sessão já abriu o app antes: o service worker do PWA guardou o
  // código. A primeira visita (sem cache) é a do login, medida acima.
  test('ficha do jogador (volta ao app): LCP até 2,5 s', async ({ page }) => {
    test.setTimeout(90_000);
    test.skip(!EMAIL_JOGADOR, 'UNI_EMAIL não configurado.');
    await page.setViewportSize({ width: 390, height: 844 });
    const sessao = await sessaoLocal(EMAIL_JOGADOR!);
    // Quem já tem sessão já entrou antes: o app guardou o papel da última visita.
    await page.addInitScript(
      ({ chave, valor, email }) => {
        window.localStorage.setItem(chave, JSON.stringify(valor));
        window.localStorage.setItem(`uni:papel:${email}`, 'jogador');
      },
      { chave: chaveSessao(), valor: sessao, email: EMAIL_JOGADOR!.toLowerCase() },
    );
    // Primeira visita, sem limitação: instala o service worker e o pré-cache.
    await page.goto('/');
    await expect(page.locator('.cabecalho-ficha__nome')).toBeVisible({ timeout: 30_000 });
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    // Volta ao app no celular, em 4G.
    await emularCelular4g(page, { cacheVazio: false });
    await page.reload();
    await expect(page.locator('.cabecalho-ficha__nome')).toBeVisible({ timeout: 30_000 });
    expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
    const lcp = await medirLcp(page);
    test.info().annotations.push({ type: 'LCP ficha (ms)', description: String(Math.round(lcp)) });
    console.log(`LCP ficha: ${Math.round(lcp)} ms`);
    expect(lcp).toBeGreaterThan(0);
    expect(lcp).toBeLessThanOrEqual(LIMITE_LCP_MS);
  });
});

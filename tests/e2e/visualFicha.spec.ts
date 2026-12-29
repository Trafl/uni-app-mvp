import { expect, test, type Page } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, garantirPcAtivo, sessaoLocal } from './supabaseLocal';

// Direção visual da Ficha (F16.4): moldura por era, estandarte da facção, faixa
// compacta sem salto na rolagem, arranjo padrão do Resumo e menu recolhido. A
// facção vem trocada só na resposta: nada é gravado.

const JOGADOR = envLocal('UNI_EMAIL');

async function abrirFicha(page: Page, largura: number) {
  await garantirPcAtivo(JOGADOR!, 'PC de teste E2E');
  const sessao = await sessaoLocal(JOGADOR!);
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(sessao)],
  );
  await page.route('**/rest/v1/ficha_sistema*', async (rota) => {
    if (rota.request().method() !== 'GET') return rota.continue();
    const resposta = await rota.fetch();
    const corpo = (await resposta.text()).replace(/"faccao":\s*(null|"\w*")/g, '"faccao":"solar"');
    await rota.fulfill({ response: resposta, body: corpo });
  });
  // Quem nunca arrumou os painéis vê o arranjo padrão.
  await page.route('**/rest/v1/preferencias_layout*', (rota) =>
    rota.request().method() === 'GET' ? rota.fulfill({ json: [] }) : rota.continue(),
  );
  await page.setViewportSize({ width: largura, height: 900 });
  await page.goto('/');
  await expect(page.locator('.atributo-card').first()).toBeVisible({ timeout: 30_000 });
}

test.beforeEach(() => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');
});

test('ficha: moldura e estandarte mudam com a era e somem no modo sóbrio', async ({ page }) => {
  await abrirFicha(page, 390);
  const html = page.locator('html');
  const moldura = () => page.locator('.cabecalho-ficha').evaluate((el) => getComputedStyle(el).borderImageSource);
  const faccao = page.locator('.cabecalho-ficha__faccao');
  const arte = () => faccao.evaluate((el) => getComputedStyle(el).backgroundImage);

  await html.evaluate((el) => el.setAttribute('data-era', 'medieval'));
  const medieval = await moldura();
  expect(medieval).toContain('data:image/svg+xml');
  expect(await arte()).toContain('data:image/svg+xml');
  await expect(faccao).toHaveText('Ascensão Solar');

  await html.evaluate((el) => el.setAttribute('data-era', 'cosmico'));
  expect(await moldura()).toContain('data:image/svg+xml');
  expect(await moldura()).not.toBe(medieval);

  // Sóbrio: borda lisa, e a facção vira uma pílula com o nome à vista.
  await html.evaluate((el) => el.setAttribute('data-sobrio', 'true'));
  expect(await moldura()).toBe('none');
  expect(await arte()).toBe('none');
  const nome = await page.locator('.cabecalho-ficha__faccao-nome').boundingBox();
  expect(nome!.width).toBeGreaterThan(20);
});

for (const largura of [390, 820, 1280]) {
  test(`ficha a ${largura} px: sem rolagem lateral, e a faixa compacta não faz a página pular`, async ({ page }) => {
    await abrirFicha(page, largura);
    const medir = () =>
      page.evaluate(() => ({
        rolado: Math.round(window.scrollY),
        grade: Math.round(document.querySelector('.grade-painel')!.getBoundingClientRect().top + window.scrollY),
        lateral: document.documentElement.scrollWidth - window.innerWidth,
      }));
    const inicio = await medir();
    expect(inicio.lateral).toBeLessThanOrEqual(0);

    // Passa pelo ponto em que a faixa entra e volta ao alto.
    for (const y of [150, 200, 250, 300, 350, 400, 450, 500, 350, 250, 150]) {
      await page.evaluate((alvo) => window.scrollTo(0, alvo), y);
      await page.waitForTimeout(80);
      expect(await medir(), `rolado até ${y}`).toEqual({ ...inicio, rolado: y });
    }
    await page.evaluate(() => window.scrollTo(0, 700));
    await expect(page.locator('.ficha-completa__cabecalho--compacto')).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('.cabecalho-ficha__retrato')).toBeVisible();
  });
}

test('ficha: o Poder total que chega depois não empurra a página', async ({ page }) => {
  let soltar = () => {};
  const espera = new Promise<void>((resolver) => (soltar = resolver));
  await page.route('**/rest/v1/rpc/poder_total*', async (rota) => {
    await espera;
    await rota.continue();
  });
  await abrirFicha(page, 390);
  const poder = page.locator('.cabecalho-ficha .ficha-ameaca');
  const topo = () => page.locator('.grade-painel').evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY));
  await expect(poder).toBeHidden();
  const antes = await topo();
  soltar();
  await expect(poder).toBeVisible();
  expect(await topo()).toBe(antes);
});

test('ficha em janela baixa: a faixa compacta entra mesmo com um salto de rolagem', async ({ page }) => {
  await abrirFicha(page, 1024);
  // O fim do cabeçalho começa abaixo da tela e termina acima dela.
  await page.setViewportSize({ width: 1024, height: 300 });
  const faixa = page.locator('.ficha-completa__cabecalho--compacto');
  await expect(faixa).toHaveCount(0);
  const fim = await page.locator('.ficha-completa__marcador').evaluate((el) => el.getBoundingClientRect().top);
  expect(fim).toBeGreaterThan(300);
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo(0, 1200));
  await expect(faixa).toHaveCount(1);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(faixa).toHaveCount(0);
});

test('ficha: abre do alto, mesmo com a aba anterior rolada', async ({ page }) => {
  await abrirFicha(page, 1280);
  await page.setViewportSize({ width: 1280, height: 420 });
  await page.getByRole('button', { name: 'Sistema', exact: true }).click();
  await expect(page.locator('.atributo-card')).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => (window.scrollTo(0, 400), Math.round(window.scrollY))))
    .toBeGreaterThan(300);
  await page.getByRole('button', { name: 'Ficha', exact: true }).click();
  await expect(page.locator('.atributo-card').first()).toBeVisible();
  await expect(page.locator('.cabecalho-ficha__retrato')).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('resumo no computador: Passivos e Bônus ao lado de Recursos; Atributos e Energia embaixo', async ({ page }) => {
  await abrirFicha(page, 1280);
  const caixa = async (id: string) => (await page.locator(`[data-painel-id="${id}"]`).boundingBox())!;
  const [recursos, passivos, bonus, atributos, energia] = await Promise.all(
    ['recursos', 'passivos', 'bonus', 'atributos', 'energia'].map(caixa),
  );
  expect(passivos.x).toBeGreaterThan(recursos.x + recursos.width - 1);
  expect(Math.abs(passivos.y - recursos.y)).toBeLessThan(2);
  expect(Math.abs(bonus.x - passivos.x)).toBeLessThan(2);
  expect(bonus.y).toBeGreaterThan(passivos.y + passivos.height - 1);
  expect(atributos.y).toBeGreaterThan(Math.max(recursos.y + recursos.height, bonus.y + bonus.height) - 1);
  expect(atributos.width).toBeGreaterThan(recursos.width * 1.9);
  expect(energia.y).toBeGreaterThan(atributos.y + atributos.height - 1);
  expect(Math.abs(energia.width - atributos.width)).toBeLessThan(2);
});

test('menu lateral: abre com os nomes e estreita ao recolher', async ({ page }) => {
  await abrirFicha(page, 1280);
  const menu = page.getByRole('complementary', { name: 'Navegação principal' });
  const largura = async () => Math.round((await menu.boundingBox())!.width);
  const rotulo = menu.locator('.shell__rotulo', { hasText: 'Conhecimentos' });
  expect(await largura()).toBe(240);
  await expect(rotulo).toBeVisible();

  await page.getByRole('button', { name: 'Recolher menu' }).click();
  await expect.poll(largura).toBe(72);
  await expect(rotulo).toBeHidden();
  await expect(menu.getByRole('button', { name: 'Conhecimentos' })).toBeVisible();

  await page.getByRole('button', { name: 'Expandir menu' }).click();
  await expect.poll(largura).toBe(240);
});

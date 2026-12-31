import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, sessaoLocal } from './supabaseLocal';
import { irPara } from './navegacao';

// F21.5: o app troca de versão sozinho, sem reinstalar. Um servidor próprio entrega o
// mesmo dist do preview e "publica" versões: muda o index.html e a revisão dele no
// sw.js, como um deploy. O navegador faz o resto de verdade.

const JOGADOR = envLocal('UNI_EMAIL');
const DIST = join(process.cwd(), 'dist');
const TIPOS: Record<string, string> = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
};

let servidor: Server;
let endereco: string;
let publicada = 1;

test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

test.beforeEach(async () => {
  publicada = 1;
  servidor = createServer((pedido, resposta) => {
    const caminho = decodeURIComponent(new URL(pedido.url!, 'http://localhost').pathname);
    let arquivo = join(DIST, caminho);
    if (!existsSync(arquivo) || statSync(arquivo).isDirectory()) arquivo = join(DIST, 'index.html');
    resposta.writeHead(200, {
      'content-type': TIPOS[extname(arquivo)] ?? 'application/octet-stream',
      'cache-control': 'public, max-age=0, must-revalidate',
    });
    if (arquivo.endsWith('index.html')) {
      resposta.end(readFileSync(arquivo, 'utf8').replace('<head>', `<head><meta name="versao-teste" content="${publicada}">`));
    } else if (caminho === '/sw.js') {
      const original = readFileSync(arquivo, 'utf8');
      const novo = original.replace(/"revision":"[^"]*","url":"index\.html"/, `"revision":"teste-${publicada}","url":"index.html"`);
      if (novo === original) throw new Error('sw.js sem a revisão do index.html.');
      resposta.end(novo);
    } else {
      createReadStream(arquivo).pipe(resposta);
    }
  });
  await new Promise<void>((pronto) => servidor.listen(0, 'localhost', pronto));
  endereco = `http://localhost:${(servidor.address() as AddressInfo).port}`;
});

test.afterEach(async () => {
  servidor.closeAllConnections();
  await new Promise((pronto) => servidor.close(pronto));
});

const versao = (page: Page) => page.locator('meta[name="versao-teste"]');

/** Abre o app na versão 1, já com o service worker no controle, e toca na tela. */
async function abrirInstalado(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(await sessaoLocal(JOGADOR!))],
  );
  await page.goto(endereco);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Passivos' })).toBeVisible();
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  await expect(versao(page)).toHaveAttribute('content', '1');
}

/** O navegador de teste nunca esconde a página: imita o app indo para segundo plano. */
async function visibilidade(page: Page, valor: 'hidden' | 'visible') {
  await page.evaluate((v) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
    document.dispatchEvent(new Event('visibilitychange'));
  }, valor);
}

const esperando = (page: Page) =>
  expect
    .poll(() => page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration('/'))?.waiting)))
    .toBe(true);

test('ao abrir o app, a versão nova entra sozinha e o destino do aviso continua valendo', async ({ page }) => {
  await abrirInstalado(page);
  publicada = 2;
  await page.goto(`${endereco}/?abrir=chat`);
  await expect(versao(page)).toHaveAttribute('content', '2');
  await expect(page.getByLabel('Mensagem do chat')).toBeVisible();
  // Uma troca só: o app não fica recarregando.
  await page.evaluate(() => { document.title = 'mesma página'; });
  await page.waitForTimeout(3_000);
  await expect(page).toHaveTitle('mesma página');
});

test('em uso, a troca espera o app sair da tela', async ({ page }) => {
  await abrirInstalado(page);
  await irPara(page, 'Itens');
  publicada = 2;
  // Voltar ao app procura a versão, mas não recarrega na cara da pessoa.
  await visibilidade(page, 'hidden');
  await visibilidade(page, 'visible');
  await esperando(page);
  await page.waitForTimeout(3_500);
  await expect(versao(page)).toHaveAttribute('content', '1');
  await expect(page.locator('.aviso-versao')).toHaveCount(0);

  await visibilidade(page, 'hidden');
  await expect(versao(page)).toHaveAttribute('content', '2');
});

test('com texto não salvo, o app avisa e só troca quando a pessoa pede', async ({ page }) => {
  await abrirInstalado(page);
  await irPara(page, 'Chat');
  const campo = page.getByLabel('Mensagem do chat');
  await campo.fill('Ainda estou escrevendo');
  publicada = 2;
  await visibilidade(page, 'hidden');
  await visibilidade(page, 'visible');

  const aviso = page.locator('.aviso-versao');
  await expect(aviso).toContainText('Versão nova disponível');
  // Quem escreve precisa do campo e do Enviar: o aviso fica acima deles.
  for (const [largura, altura] of [[1280, 800], [768, 1024], [390, 844]]) {
    await page.setViewportSize({ width: largura, height: altura });
    await aviso.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const [caixaAviso, caixaForm] = [await aviso.boundingBox(), await page.locator('.chat-form').boundingBox()];
    expect(caixaAviso!.y + caixaAviso!.height, `a ${largura} px`).toBeLessThanOrEqual(caixaForm!.y);
    await page.screenshot({ path: test.info().outputPath(`aviso-${largura}.png`) });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await aviso.getByRole('button', { name: 'Fechar aviso de versão nova' }).click();
  await expect(aviso).toHaveCount(0);

  await visibilidade(page, 'hidden');
  await page.waitForTimeout(4_000);
  await expect(versao(page)).toHaveAttribute('content', '1');
  await expect(campo).toHaveValue('Ainda estou escrevendo');

  await visibilidade(page, 'visible');
  await aviso.getByRole('button', { name: 'Atualizar' }).click();
  await expect(versao(page)).toHaveAttribute('content', '2');
});

test('Sistema > Sobre o app mostra a versão, procura e atualiza', async ({ page }) => {
  await abrirInstalado(page);
  await irPara(page, 'Sistema');
  const sobre = page.locator('.sobre-app');
  await expect(sobre).toContainText(/Versão de \d{2}\/\d{2}\/\d{4}, \d{2}h\d{2}/);
  await expect(sobre).toContainText(/código ([0-9a-f]{7}|local)/);
  const procurar = sobre.getByRole('button', { name: 'Procurar versão nova' });
  await procurar.click();
  await expect(sobre).toContainText('O app está em dia.');
  await expect(procurar).toBeEnabled();
  await sobre.scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath('sobre.png') });

  publicada = 2;
  await procurar.click();
  await expect(sobre).toContainText('Há uma versão nova.');
  await expect(versao(page)).toHaveAttribute('content', '1');
  await sobre.getByRole('button', { name: 'Atualizar' }).click();
  await expect(versao(page)).toHaveAttribute('content', '2');
});

import { expect, test } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, headersRest, sessaoLocal } from './supabaseLocal';

// F12.3 — upload de imagem com formato inválido (spec 13): o navegador
// recusa GIF e SVG antes de enviar, e o servidor recusa conteúdo que não é
// JPEG, PNG ou WebP, mesmo com nome e tipo de PNG. Nada é gravado.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');

test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

const GIF = Buffer.from('R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64');
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>');

test('upload: o navegador recusa GIF e SVG antes de enviar', async ({ page }) => {
  const sessao = await sessaoLocal(JOGADOR!);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
  const envios: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/functions/v1/validar-upload-imagem')) envios.push(r.url());
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Trocar ícone e retrato' }).click();
  const gaveta = page.getByRole('dialog', { name: 'Imagens da ficha' });
  await expect(gaveta).toBeVisible();
  await gaveta.getByRole('button', { name: /Enviar/ }).first().click();
  const arquivo = gaveta.getByLabel('Enviar imagem');

  await arquivo.setInputFiles({ name: 'animada.gif', mimeType: 'image/gif', buffer: GIF });
  await expect(gaveta.getByRole('alert')).toHaveText('Formato não suportado. Envie uma imagem JPEG, PNG ou WebP.');

  await arquivo.setInputFiles({ name: 'vetor.svg', mimeType: 'image/svg+xml', buffer: SVG });
  await expect(gaveta.getByRole('alert')).toHaveText('Formato não suportado. Envie uma imagem JPEG, PNG ou WebP.');

  // O campo é limpo e nada foi enviado ao servidor.
  await expect(arquivo).toHaveValue('');
  expect(envios).toEqual([]);
});

test('upload: o servidor recusa conteúdo que não é imagem aceita, mesmo com nome .png', async () => {
  const token = String((await sessaoLocal(JOGADOR!)).access_token);
  const nome = `E2E Invalida ${Date.now().toString(36)}`;

  async function enviar(conteudo: Buffer, nomeArquivo: string, tipo: string) {
    const formulario = new FormData();
    formulario.append('file', new Blob([conteudo], { type: tipo }), nomeArquivo);
    formulario.append('thumbnail', new Blob([conteudo], { type: tipo }), `mini-${nomeArquivo}`);
    formulario.append('nome', nome);
    formulario.append('etiquetas', JSON.stringify(['e2e']));
    formulario.append('tipo', 'ilustracao');
    const resposta = await fetch(`${SUPABASE_URL}/functions/v1/validar-upload-imagem`, {
      method: 'POST',
      headers: { apikey: CHAVE_PUBLICA!, Authorization: `Bearer ${token}` },
      body: formulario,
      signal: AbortSignal.timeout(30_000),
    });
    return { status: resposta.status, corpo: (await resposta.json()) as { error?: string } };
  }

  // GIF disfarçado de PNG: o servidor olha o conteúdo, não o nome.
  const gif = await enviar(GIF, 'disfarce.png', 'image/png');
  expect(gif.status).toBe(415);
  expect(gif.corpo.error).toContain('Formato não suportado');

  // Texto qualquer com nome de imagem.
  const texto = await enviar(Buffer.from('não sou uma imagem'), 'texto.png', 'image/png');
  expect(texto.status).toBe(415);

  // Nenhuma mídia foi gravada com esse nome.
  const mestre = String((await sessaoLocal(MESTRE)).access_token);
  const midias = await fetch(`${SUPABASE_URL}/rest/v1/midias?nome=eq.${encodeURIComponent(nome)}&select=id`, {
    headers: headersRest(mestre),
  });
  expect(await midias.json()).toEqual([]);
});

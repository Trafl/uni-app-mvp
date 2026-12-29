import { expect, test, type Page } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, headersRest, sessaoLocal } from './supabaseLocal';
import { irPara } from './navegacao';

// F19.1: aba Biblioteca do mestre, com o espaço dos dois bancos, todas as imagens, onde
// cada uma é usada e como apagar. F19.2: a mesma aba para o jogador.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');
const MB = 1024 * 1024;

test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

async function entrar(page: Page, email: string) {
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(await sessaoLocal(email))],
  );
  await page.goto('/');
  await expect(page.getByLabel('Sistema', { exact: true }).or(page.getByRole('button', { name: 'Mais opções' })).first()).toBeVisible();
}

const semSobra = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('mestre: vê o espaço, envia, acha onde a imagem é usada e apaga', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  const headers = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  const s = Date.now().toString(36);
  const nome = `E2E Biblioteca ${s}`;
  const itemId = `B${s.toUpperCase()}000000000`.slice(0, 10);
  const lerItem = async () =>
    (await (await fetch(`${SUPABASE_URL}/rest/v1/itens?id=eq.${itemId}&select=nome,midia_id`, { headers })).json()) as {
      nome: string;
      midia_id: string | null;
    }[];

  try {
    await entrar(page, MESTRE);
    // A barra de espaço saiu de Contas.
    await page.getByRole('tab', { name: 'Contas' }).click();
    await expect(page.getByLabel('E-mail do jogador')).toBeVisible();
    await expect(page.getByRole('progressbar')).toHaveCount(0);

    await irPara(page, 'Biblioteca');
    await expect(page.getByRole('heading', { name: 'Biblioteca', exact: true })).toBeVisible();
    for (const [banco, total] of [['Banco de imagens', '1 GB'], ['Banco de dados', '500 MB']]) {
      const medidor = page.getByRole('group', { name: banco });
      await expect(medidor.getByText(/^[\d.,]+ MB livres$/)).toBeVisible();
      await expect(medidor.getByText(new RegExp(`MB usados de ${total} \\(`))).toBeVisible();
    }

    // Uma cor por execução: o app reaproveita imagem de conteúdo igual.
    const png = await page.evaluate(() => {
      const tela = document.createElement('canvas');
      tela.width = tela.height = 24;
      const tinta = tela.getContext('2d')!;
      for (let i = 0; i < 24; i++) {
        tinta.fillStyle = `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')}`;
        tinta.fillRect(i, 0, 1, 24);
      }
      return tela.toDataURL('image/png').split(',')[1];
    });
    page.once('dialog', (dialogo) => void dialogo.accept()); // "pode ficar borrada"
    await page.getByRole('button', { name: 'Enviar imagem' }).click();
    await page.locator('input[type=file]').setInputFiles({
      name: 'bib.png',
      mimeType: 'image/png',
      buffer: Buffer.from(png, 'base64'),
    });
    await page.getByLabel('Nome da imagem').fill(nome);
    await page.getByLabel(/^Etiquetas/).fill('e2ebib');
    await page.getByRole('button', { name: 'Enviar imagem' }).click();
    await expect(page.getByText('Imagem enviada.')).toBeVisible({ timeout: 45_000 });
    await page.getByRole('button', { name: 'Fechar envio' }).click();

    await page.getByLabel('Buscar por nome ou etiqueta').fill(nome);
    const cartao = page.getByRole('list', { name: 'Imagens da campanha' }).getByRole('button', { name: nome });
    await expect(cartao).toContainText('Sem uso');
    await expect(cartao.locator('img')).toHaveJSProperty('complete', true);

    // Usada num item e dentro do texto do mesmo item: um lugar só.
    const [midia] = (await (
      await fetch(`${SUPABASE_URL}/rest/v1/midias?nome=eq.${encodeURIComponent(nome)}&select=id`, { headers })
    ).json()) as { id: string }[];
    const criacao = await fetch(`${SUPABASE_URL}/rest/v1/itens`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        id: itemId,
        nome: `E2E Lança ${s}`,
        categoria: 'item',
        midia_id: midia.id,
        descricao_md: `![x](midia:${midia.id})`,
      }),
    });
    expect(criacao.ok, await criacao.text()).toBeTruthy();

    await page.reload();
    await expect(page.getByRole('button', { name: 'Mais opções' })).toBeVisible();
    await irPara(page, 'Biblioteca');
    await page.getByLabel('Buscar por nome ou etiqueta').fill(nome);
    await expect(cartao).toContainText('Usada em 1 lugar');
    await cartao.click();
    const detalhe = page.getByRole('dialog', { name: nome });
    await expect(detalhe).toContainText(`Item: E2E Lança ${s}`);
    await expect(detalhe).toContainText('24 × 24 px');
    await expect(detalhe).toContainText(MESTRE);
    await detalhe.getByRole('button', { name: 'Fechar' }).click();
    await expect(cartao).toBeFocused();
    expect((await lerItem())[0].midia_id).toBe(midia.id);

    await cartao.click();
    await detalhe.getByRole('button', { name: 'Apagar' }).click();
    const confirma = page.getByRole('dialog', { name: `Apagar "${nome}"?` });
    await expect(confirma).toContainText('Não tem volta. O lugar que a usa fica sem imagem.');
    await expect(confirma.getByRole('button', { name: 'Cancelar' })).toBeFocused();
    await confirma.getByRole('button', { name: 'Apagar' }).click();
    await expect(confirma).toBeHidden();
    await expect(page.getByText('Nenhuma imagem corresponde aos filtros.')).toBeVisible();
    await expect(page.getByText(/^0 de \d+ image/)).toBeFocused();
    expect(await lerItem()).toEqual([{ nome: `E2E Lança ${s}`, midia_id: null }]);
    expect(await semSobra(page)).toBeLessThanOrEqual(0);
  } finally {
    await fetch(`${SUPABASE_URL}/rest/v1/itens?id=eq.${itemId}`, { method: 'DELETE', headers });
    const sobras = (await (
      await fetch(
        `${SUPABASE_URL}/rest/v1/midias?nome=eq.${encodeURIComponent(nome)}&select=id,bucket_id,caminho_storage,caminho_miniatura`,
        { headers },
      )
    ).json()) as { id: string; bucket_id: string; caminho_storage: string; caminho_miniatura: string | null }[];
    for (const midia of sobras) {
      await fetch(`${SUPABASE_URL}/rest/v1/rpc/apagar_midia`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ p_midia: midia.id }),
      });
      await fetch(`${SUPABASE_URL}/storage/v1/object/${midia.bucket_id}`, {
        method: 'DELETE',
        headers,
        body: JSON.stringify({ prefixes: [midia.caminho_storage, midia.caminho_miniatura].filter(Boolean) }),
      });
    }
  }
});

test('mestre: avisos de espaço, falha de leitura, filtros e páginas', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  let falhar = true;
  await page.route('**/rest/v1/rpc/espaco_usado_storage*', (rota) => rota.fulfill({ json: 0.85 * 1024 * MB }));
  await page.route('**/rest/v1/rpc/espaco_usado_banco*', (rota) =>
    falhar ? rota.fulfill({ status: 500, json: { message: 'fora do ar' } }) : rota.fulfill({ json: 480 * MB }),
  );
  const imagens = Array.from({ length: 23 }, (_, i) => ({
    id: `f1910000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    bucket_id: 'midias',
    caminho_storage: `midias/falsa-${i}.png`,
    caminho_miniatura: null,
    largura: 10,
    altura: 10,
    bytes: (i + 1) * 1024,
    nome: `Falsa ${i + 1}`,
    etiquetas: ['falsa'],
    tipo: 'ilustracao',
    pixel_art_compartilhada: false,
    enviado_por: MESTRE,
    enviado_em: new Date(Date.UTC(2026, 0, 31 - i)).toISOString(),
  }));
  await page.route('**/rest/v1/midias?*', (rota) => rota.fulfill({ json: imagens }));
  await page.route('**/rest/v1/rpc/usos_das_imagens*', (rota) =>
    rota.fulfill({ json: [{ midia_id: imagens[4].id, usos: [{ origem: 'lore', nome: 'Solares', dono: null }] }] }),
  );

  await entrar(page, MESTRE);
  await irPara(page, 'Biblioteca');
  const deImagens = page.getByRole('group', { name: 'Banco de imagens' });
  await expect(deImagens).toHaveAttribute('data-nivel', 'aviso');
  await expect(deImagens).toContainText('Está enchendo. Ordene por "Maiores" para achar o que apagar.');
  const deDados = page.getByRole('group', { name: 'Banco de dados' });
  await expect(deDados.getByRole('alert')).toHaveText('Não foi possível ler o espaço agora.');
  falhar = false;
  await deDados.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(deDados).toHaveAttribute('data-nivel', 'cheio');
  await expect(deDados).toContainText('Quase sem espaço: logo o app pode parar de salvar.');

  const cartoes = page.getByRole('list', { name: 'Imagens da campanha' }).getByRole('button');
  await expect(cartoes).toHaveCount(20);
  await expect(page.getByText('23 imagens')).toBeVisible();
  await expect(cartoes.first()).toContainText('Falsa 1');
  await page.getByRole('button', { name: 'Próxima' }).click();
  await expect(cartoes).toHaveCount(3);
  // Mudar a ordem volta à primeira página.
  await page.getByLabel('Ordem').selectOption('maiores');
  await expect(page.getByText('Página 1 de 2')).toBeVisible();
  await expect(cartoes.first()).toContainText('Falsa 23');
  await page.getByLabel('Uso').selectOption('em_uso');
  await expect(cartoes).toHaveCount(1);
  await expect(page.getByText('1 de 23 imagens')).toBeVisible();
  await expect(cartoes.first()).toContainText('Usada em 1 lugar');
  expect(await semSobra(page)).toBeLessThanOrEqual(0);
});

test('jogador: vê os medidores e as imagens dele, sem uso, sem e-mail alheio e sem apagar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const falsa = (n: number, enviado_por: string) => ({
    id: `f1920000-0000-4000-8000-00000000000${n}`,
    bucket_id: 'midias',
    caminho_storage: `midias/falsa-${n}.png`,
    caminho_miniatura: null,
    largura: 10,
    altura: 10,
    bytes: 2048,
    nome: `Falsa ${n}`,
    etiquetas: ['falsa'],
    tipo: 'pixel_art',
    pixel_art_compartilhada: true,
    enviado_por,
    enviado_em: new Date(Date.UTC(2026, 0, n)).toISOString(),
  });
  await page.route('**/rest/v1/midias?*', (rota) => rota.fulfill({ json: [falsa(1, JOGADOR!), falsa(2, MESTRE)] }));
  await page.route('**/rest/v1/rpc/espaco_usado_storage*', (rota) => rota.fulfill({ json: 0.85 * 1024 * MB }));
  let pediuUsos = false;
  await page.route('**/rest/v1/rpc/usos_das_imagens*', (rota) => {
    pediuUsos = true;
    return rota.continue();
  });

  await entrar(page, JOGADOR!);
  await irPara(page, 'Biblioteca');
  await expect(page.getByRole('group', { name: 'Banco de imagens' })).toContainText('Está enchendo. Avise o mestre.');
  // Este número vem do banco de verdade.
  await expect(page.getByRole('group', { name: 'Banco de dados' }).getByText(/^[\d.,]+ MB livres$/)).toBeVisible();
  await expect(page.getByLabel('Uso', { exact: true })).toHaveCount(0);

  const cartoes = page.getByRole('list', { name: 'Imagens que você pode ver' }).getByRole('button');
  await expect(cartoes).toHaveCount(2);
  await expect(cartoes.first()).not.toContainText('uso');
  await cartoes.filter({ hasText: 'Falsa 2' }).click();
  const doMestre = page.getByRole('dialog', { name: 'Falsa 2' });
  await expect(doMestre).toContainText('10 × 10 px');
  await expect(doMestre).not.toContainText('Enviada por');
  await expect(doMestre.getByRole('button')).toHaveText(['Fechar']);
  await doMestre.getByRole('button', { name: 'Fechar' }).click();
  await cartoes.filter({ hasText: 'Falsa 1' }).click();
  await expect(page.getByRole('dialog', { name: 'Falsa 1' })).toContainText('Você');
  await page.getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: 'Enviar imagem' }).click();
  await expect(page.locator('input[type=file]')).toBeAttached();
  expect(await semSobra(page)).toBeLessThanOrEqual(0);
  expect(pediuUsos).toBe(false);

  const headers = headersRest(String((await sessaoLocal(JOGADOR!)).access_token));
  const chamar = (funcao: string, corpo: object) =>
    fetch(`${SUPABASE_URL}/rest/v1/rpc/${funcao}`, { method: 'POST', headers, body: JSON.stringify(corpo) });
  expect((await chamar('usos_das_imagens', {})).ok).toBeFalsy();
  expect((await chamar('apagar_midia', { p_midia: falsa(1, '').id })).ok).toBeFalsy();
});

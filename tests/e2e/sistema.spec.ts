import { expect, test, type Page } from '@playwright/test';
import {
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
  SUPABASE_URL,
} from './supabaseLocal';
import { irPara } from './navegacao';

// F8.3 — sistema de jogo: PDF até 15 MB no bucket 'sistema' e atalhos com
// nome/link/texto/ordem. Só o mestre envia e edita; todos leem/abrem.

const EMAIL_MESTRE = 'unipolaris@gmail.com';

// PDF mínimo válido (%PDF-1.4 com xref simples não é exigido para upload;
// o Storage valida só o MIME declarado e o tamanho).
const PDF_MINIMO = Buffer.from(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
    '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
    '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 100 100]>>endobj\n' +
    'trailer<</Root 1 0 R>>\n%%EOF\n',
);

test('sistema de jogo: mestre envia PDF e atalhos; jogador só lê', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const sufixo = Date.now().toString(36);
  const nomePdf = `RegrasE2E ${sufixo}`;
  const nomeAtalho = `AtalhoE2E ${sufixo}`;
  const pdfIds: string[] = [];
  const atalhoIds: string[] = [];

  const sessaoMestre = await sessaoLocal(EMAIL_MESTRE);
  const headersMestre = headersRest(String(sessaoMestre.access_token));

  await entrarComo(page, EMAIL_MESTRE);

  try {
    await page.goto('/');
    await irPara(page, 'Sistema');
    await expect(
      page.getByRole('heading', { name: 'Sistema de jogo' }),
    ).toBeVisible({ timeout: 30_000 });

    // Envia um PDF pequeno.
    await page.locator('input[type="file"]').setInputFiles({
      name: 'regras.pdf',
      mimeType: 'application/pdf',
      buffer: PDF_MINIMO,
    });
    await page.getByLabel('Nome de exibição (opcional)').fill(nomePdf);
    await page.getByRole('button', { name: 'Enviar PDF' }).click();
    const itemPdf = page.locator('.sistema-item', { hasText: nomePdf });
    await expect(itemPdf).toBeVisible({ timeout: 20_000 });
    const pdfLinha = (await restGet('pdfs_sistema', headersMestre)) as {
      id: string;
      nome: string;
    }[];
    const pdf = pdfLinha.find((p) => p.nome === nomePdf);
    expect(pdf).toBeTruthy();
    pdfIds.push(pdf!.id);

    // Cria dois atalhos e reordena.
    const formNovo = page.locator('.sistema-atalho-form').last();
    await formNovo.getByLabel('Nome', { exact: true }).fill(`${nomeAtalho} A`);
    await formNovo.getByLabel('Link (opcional)').fill('https://exemplo.com/a');
    await formNovo.getByLabel('Texto de referência (opcional)').fill('Ver na mesa');
    await formNovo.getByRole('button', { name: 'Adicionar atalho' }).click();
    // O formulário só limpa depois que o insert+reload terminam; esperar o
    // reset antes de preencher o segundo atalho evita corrida.
    await expect(formNovo.getByLabel('Nome', { exact: true })).toHaveValue('', {
      timeout: 15_000,
    });
    await expect(
      page.locator('.sistema-item', { hasText: `${nomeAtalho} A` }),
    ).toBeVisible({ timeout: 15_000 });
    await formNovo.getByLabel('Nome', { exact: true }).fill(`${nomeAtalho} B`);
    await formNovo.getByRole('button', { name: 'Adicionar atalho' }).click();
    await expect(
      page.locator('.sistema-item', { hasText: `${nomeAtalho} A` }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(
      page.locator('.sistema-item', { hasText: `${nomeAtalho} B` }),
    ).toBeVisible();

    const atalhos = (await restGet('atalhos_sistema?select=id,nome&order=ordem', headersMestre)) as {
      id: string;
      nome: string;
    }[];
    const a = atalhos.find((x) => x.nome === `${nomeAtalho} A`);
    const b = atalhos.find((x) => x.nome === `${nomeAtalho} B`);
    atalhoIds.push(a!.id, b!.id);
    // A foi criado antes de B → A vem primeiro.
    expect(atalhos.indexOf(a!)).toBeLessThan(atalhos.indexOf(b!));

    // Edita o atalho A. Ao abrir, o item vira formulário (o nome sai do
    // texto visível), então o seletor mira o form dentro do item.
    const linhaA = page.locator('.sistema-item', { hasText: `${nomeAtalho} A` });
    await linhaA.getByRole('button', { name: 'Editar' }).click();
    const formEdit = page.locator('.sistema-item', {
      has: page.locator('.sistema-atalho-form'),
    });
    await formEdit.getByLabel('Nome', { exact: true }).fill(`${nomeAtalho} A2`);
    await formEdit.getByRole('button', { name: 'Salvar' }).click();
    await expect(
      page.locator('.sistema-item', { hasText: `${nomeAtalho} A2` }),
    ).toBeVisible({ timeout: 15_000 });

    // F8.4 — ajuda mostra o manual do mestre.
    await page.getByRole('button', { name: 'Ajuda — manual de uso' }).click();
    await expect(
      page.getByRole('heading', { name: 'Manual do mestre' }),
    ).toBeVisible();
    await expect(page.getByText('Só você vê os guias')).toBeVisible();
  } finally {
    for (const id of atalhoIds) {
      await restDel(`atalhos_sistema?id=eq.${id}`, headersMestre);
    }
    for (const id of pdfIds) {
      const pdf = (await restGet(`pdfs_sistema?id=eq.${id}&select=caminho_storage,bucket_id`, headersMestre)) as {
        caminho_storage: string;
        bucket_id: string;
      }[];
      if (pdf[0]) {
        await fetch(`${SUPABASE_URL}/storage/v1/object/${pdf[0].bucket_id}/${pdf[0].caminho_storage}`, {
          method: 'DELETE',
          headers: headersMestre,
        });
      }
      await restDel(`pdfs_sistema?id=eq.${id}`, headersMestre);
    }
  }
});

test('sistema de jogo: jogador vê PDFs e atalhos, mas não edita', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const emailJogador = envLocal('UNI_EMAIL');
  test.skip(!emailJogador, 'UNI_EMAIL não configurado.');

  // Nomes únicos por execução: evita dados de rodadas anteriores (strict mode).
  const sufixoJogador = Date.now().toString(36);
  const nomePdfJogador = `PDF Jogador E2E ${sufixoJogador}`;
  const nomeAtalhoJogador = `Atalho do jogador E2E ${sufixoJogador}`;

  // Semeia um PDF e um atalho como mestre via REST.
  const sessaoMestre = await sessaoLocal(EMAIL_MESTRE);
  const headersMestre = headersRest(String(sessaoMestre.access_token));
  const caminho = `sistema/e2e-${Date.now().toString(36)}.pdf`;
  await fetch(`${SUPABASE_URL}/storage/v1/object/sistema/${caminho}`, {
    method: 'POST',
    headers: { ...headersMestre, 'Content-Type': 'application/pdf' },
    body: PDF_MINIMO,
  });
  const pdf = (await restGet('pdfs_sistema', headersMestre, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      nome: nomePdfJogador,
      caminho_storage: caminho,
      bytes: PDF_MINIMO.length,
      bucket_id: 'sistema',
    }),
  })) as { id: string }[];
  const atalho = (await restGet('atalhos_sistema', headersMestre, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ nome: nomeAtalhoJogador, link: 'https://exemplo.com' }),
  })) as { id: string }[];

  try {
    await entrarComo(page, emailJogador!);
    await page.goto('/');
    await irPara(page, 'Sistema');
    await expect(
      page.getByRole('heading', { name: 'Sistema de jogo' }),
    ).toBeVisible({ timeout: 30_000 });

    // Jogador vê os dois conteúdos, sem formulários de edição.
    await expect(
      page.locator('.sistema-item', { hasText: nomePdfJogador }),
    ).toBeVisible();
    await expect(
      page.locator('.sistema-item', { hasText: nomeAtalhoJogador }),
    ).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Adicionar atalho' }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: nomeAtalhoJogador }),
    ).toBeVisible();

    // F8.4 — ajuda mostra o manual do jogador.
    await page.getByRole('button', { name: 'Ajuda — manual de uso' }).click();
    await expect(
      page.getByRole('heading', { name: 'Manual do jogador' }),
    ).toBeVisible();
    await expect(page.getByText('Só você vê os guias')).toHaveCount(0);

    // E o RLS bloqueia escrita direta do jogador.
    const sessaoJogador = await sessaoLocal(emailJogador!);
    const headersJogador = headersRest(String(sessaoJogador.access_token));
    const tentativaPdf = await fetch(`${SUPABASE_URL}/rest/v1/pdfs_sistema`, {
      method: 'POST',
      headers: { ...headersJogador, Prefer: 'return=representation' },
      body: JSON.stringify({
        nome: 'invasão',
        caminho_storage: 'sistema/invasao.pdf',
        bytes: 10,
        bucket_id: 'sistema',
      }),
    });
    expect([401, 403]).toContain(tentativaPdf.status);
    const tentativaAtalho = await fetch(`${SUPABASE_URL}/rest/v1/atalhos_sistema`, {
      method: 'POST',
      headers: headersJogador,
      body: JSON.stringify({ nome: 'invasão' }),
    });
    expect([401, 403]).toContain(tentativaAtalho.status);
  } finally {
    await restDel(`atalhos_sistema?id=eq.${atalho[0].id}`, headersMestre);
    await fetch(`${SUPABASE_URL}/storage/v1/object/sistema/${caminho}`, {
      method: 'DELETE',
      headers: headersMestre,
    });
    await restDel(`pdfs_sistema?id=eq.${pdf[0].id}`, headersMestre);
  }
});

async function entrarComo(page: Page, email: string) {
  const sessao = await sessaoLocal(email);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
}

async function restGet(
  caminho: string,
  headers: Record<string, string>,
  init?: RequestInit,
): Promise<unknown> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    ...init,
    headers: { ...headers, ...(init?.headers ?? {}) },
  });
  const texto = await res.text();
  return texto ? JSON.parse(texto) : null;
}

async function restDel(caminho: string, headers: Record<string, string>): Promise<void> {
  await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    method: 'DELETE',
    headers,
  });
}

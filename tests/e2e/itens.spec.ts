import { expect, test } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';

// Itens (F4.2/F4.3): o jogador cria na própria ficha e reivindica pelo ID;
// o mestre cria no armazém. Os itens de teste são apagados via REST no fim.

const MESTRE = 'pivolluz@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');

async function injetarSessao(
  contexto: import('@playwright/test').BrowserContext,
  email: string,
) {
  const sessao = await sessaoLocal(email);
  await contexto.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(sessao)],
  );
}

async function apagarItensPorNome(token: string, nome: string) {
  await fetch(`${SUPABASE_URL}/rest/v1/itens?nome=eq.${encodeURIComponent(nome)}`, {
    method: 'DELETE',
    headers: headersRest(token),
  });
}

test('itens: jogador cria e reivindica; mestre cria no armazém', async ({ browser }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

  const tokenMestre = String((await sessaoLocal(MESTRE)).access_token);
  const nomeJogador = `E2E Item Jogador ${Date.now()}`;
  const nomeMestre = `E2E Equipamento Mestre ${Date.now()}`;
  let idArmazem = '';

  try {
    // Mestre: aba Armazém cria equipamento com dado; o ID de 10 caracteres aparece.
    const contextoMestre = await browser.newContext();
    await injetarSessao(contextoMestre, MESTRE);
    const paginaMestre = await contextoMestre.newPage();
    await paginaMestre.goto('/');
    await paginaMestre.getByRole('button', { name: 'Armazém' }).click();

    const formMestre = paginaMestre.locator('.form-item');
    await expect(formMestre).toBeVisible();
    await formMestre.locator('input').first().fill(nomeMestre);
    await formMestre.locator('select').first().selectOption('equipamento');
    await formMestre.locator('select').nth(1).selectOption('D6');
    await formMestre.getByRole('button', { name: 'Criar no armazém' }).click();

    const itemMestre = paginaMestre.locator('.aba-itens__item', { hasText: nomeMestre });
    await expect(itemMestre).toBeVisible();
    idArmazem = (await itemMestre.locator('.item-id').innerText()).trim();
    expect(idArmazem).toMatch(/^[A-Za-z0-9]{10}$/);
    await expect(itemMestre).toContainText('Dado: D6');
    await contextoMestre.close();

    // Jogador: cria item na própria ficha e reivindica o do armazém pelo ID.
    const contextoJogador = await browser.newContext();
    await injetarSessao(contextoJogador, JOGADOR!);
    const pagina = await contextoJogador.newPage();
    await pagina.goto('/');
    await pagina.getByRole('button', { name: 'Itens' }).click();

    const form = pagina.locator('.form-item');
    await expect(form).toBeVisible();
    await form.locator('input').first().fill(nomeJogador);
    await form.getByRole('button', { name: 'Criar item' }).click();
    await expect(pagina.locator('.aba-itens__item', { hasText: nomeJogador })).toBeVisible();

    // Reivindicação pelo ID de 10 caracteres (spec 6.3).
    const campoId = pagina.getByLabel('ID do item para reivindicar');
    await campoId.fill(idArmazem);
    await pagina.getByRole('button', { name: 'Reivindicar' }).click();
    await expect(pagina.locator('.aba-itens__item', { hasText: nomeMestre })).toBeVisible();
    await expect(pagina.locator('.aba-itens__item', { hasText: nomeMestre })).toContainText('D6');
    await contextoJogador.close();
  } finally {
    await apagarItensPorNome(tokenMestre, nomeJogador);
    await apagarItensPorNome(tokenMestre, nomeMestre);
  }
});

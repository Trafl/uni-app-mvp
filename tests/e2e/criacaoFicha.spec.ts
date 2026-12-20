import { expect, test, type Browser } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  garantirUsuarioTeste,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { irPara } from './navegacao';

// F12.3 — criação de ficha de ponta a ponta (spec 13): o mestre cadastra o
// e-mail na aba Contas, a pessoa entra pela primeira vez, não tem PC e cria a
// própria ficha. Conta fixa; a limpeza apaga o PC e o cadastro.

const MESTRE = 'unipolaris@gmail.com';
const NOVO = 'f123.novo@exemplo.com';

test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');

async function limpar(tokenMestre: string) {
  const headers = headersRest(tokenMestre);
  await fetch(`${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(NOVO)}`, {
    method: 'DELETE',
    headers,
  });
  await fetch(`${SUPABASE_URL}/rest/v1/usuarios_autorizados?email=eq.${encodeURIComponent(NOVO)}`, {
    method: 'DELETE',
    headers,
  });
}

async function paginaComo(browser: Browser, email: string) {
  const contexto = await browser.newContext();
  const page = await contexto.newPage();
  const sessao = await sessaoLocal(email);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
  return { contexto, page };
}

test('criação de ficha: mestre cadastra o jogador e ele cria o próprio PC', async ({ browser }) => {
  test.setTimeout(120_000);
  const tokenMestre = String((await sessaoLocal(MESTRE)).access_token);
  await limpar(tokenMestre);
  const nomePc = `PC Novo ${Date.now().toString(36)}`;

  try {
    // Mestre cadastra o e-mail em Fichas > Contas.
    const mestre = await paginaComo(browser, MESTRE);
    await mestre.page.goto('/');
    await irPara(mestre.page, 'Fichas');
    await mestre.page.getByRole('tab', { name: 'Contas' }).click();
    await mestre.page.getByLabel('E-mail do jogador').fill(NOVO);
    await mestre.page.getByRole('button', { name: 'Cadastrar jogador' }).click();
    await expect(mestre.page.getByText(`${NOVO} cadastrado como jogador.`, { exact: false })).toBeVisible();
    await mestre.contexto.close();

    // A pessoa entra com a conta (no Supabase real, o primeiro login Google).
    await garantirUsuarioTeste(NOVO);

    // A pessoa entra: sem PC, a tela pede para criar.
    const jogador = await paginaComo(browser, NOVO);
    await jogador.page.goto('/');
    await expect(jogador.page.getByRole('heading', { name: 'Crie seu personagem' })).toBeVisible({ timeout: 20_000 });
    await jogador.page.getByLabel('Nome do personagem').fill(nomePc);
    await jogador.page.getByRole('button', { name: 'Criar ficha' }).click();

    // A ficha abre com o nome e continua lá ao recarregar.
    await expect(jogador.page.locator('.cabecalho-ficha__nome')).toHaveText(nomePc, { timeout: 20_000 });
    await jogador.page.reload();
    await expect(jogador.page.locator('.cabecalho-ficha__nome')).toHaveText(nomePc, { timeout: 20_000 });
    await jogador.contexto.close();

    // O PC nasce ativo e é do jogador.
    const resposta = await fetch(
      `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(NOVO)}&select=nome,tipo,ativo`,
      { headers: headersRest(tokenMestre) },
    );
    expect(await resposta.json()).toEqual([{ nome: nomePc, tipo: 'PC', ativo: true }]);
  } finally {
    await limpar(tokenMestre);
  }
});

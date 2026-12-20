import { expect, test } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  envLocal,
  garantirUsuarioTeste,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { irPara } from './navegacao';

// F12.3 — fluxo de login (spec 13): a tela só oferece Google; conta que o
// mestre não cadastrou é recusada e desconectada; "Sair" volta ao login.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');
const DESCADASTRADO = 'f123.descadastrado@exemplo.com';
const ESTRANHO = 'f123.estranho@exemplo.com';

async function autorizados(token: string, metodo: 'POST' | 'DELETE', email: string) {
  const url = metodo === 'POST'
    ? `${SUPABASE_URL}/rest/v1/usuarios_autorizados`
    : `${SUPABASE_URL}/rest/v1/usuarios_autorizados?email=eq.${encodeURIComponent(email)}`;
  await fetch(url, {
    method: metodo,
    headers: { ...headersRest(token), Prefer: 'resolution=ignore-duplicates' },
    body: metodo === 'POST' ? JSON.stringify({ email, papel: 'jogador' }) : undefined,
  });
}

test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');

test('login: sem sessão, a tela leva ao Google', async ({ page }) => {
  let urlAutorizacao = '';
  await page.route('**/auth/v1/authorize**', async (rota) => {
    urlAutorizacao = rota.request().url();
    await rota.fulfill({ status: 200, contentType: 'text/html', body: '<p>Google (simulado)</p>' });
  });

  await page.goto('/');
  const origem = new URL(page.url()).origin;
  const botao = page.getByRole('button', { name: 'Entrar com Google' });
  await expect(botao).toBeVisible();
  await botao.click();

  await expect.poll(() => urlAutorizacao).toContain('provider=google');
  expect(new URL(urlAutorizacao).searchParams.get('redirect_to')).toBe(origem);
});

test('login: e-mail que o mestre nunca cadastrou nem cria conta', async () => {
  const cadastro = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: CHAVE_PUBLICA!, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ESTRANHO, password: 'qualquer-senha-123' }),
  });
  expect(cadastro.ok).toBe(false);
  await expect(sessaoLocal(ESTRANHO)).rejects.toThrow('Login de teste falhou');
});

test('login: conta descadastrada pelo mestre é recusada e desconectada', async ({ page }) => {
  // A conta existiu (o mestre cadastrou) e depois foi removida da lista.
  const mestre = String((await sessaoLocal(MESTRE)).access_token);
  await autorizados(mestre, 'POST', DESCADASTRADO);
  await garantirUsuarioTeste(DESCADASTRADO);
  await autorizados(mestre, 'DELETE', DESCADASTRADO);

  const sessao = await sessaoLocal(DESCADASTRADO);
  await page.addInitScript(
    ({ chave, valor }) => {
      // Só na primeira carga: depois o app precisa poder apagar a sessão.
      if (!sessionStorage.getItem('e2e-sessao-injetada')) {
        sessionStorage.setItem('e2e-sessao-injetada', '1');
        window.localStorage.setItem(chave, JSON.stringify(valor));
      }
    },
    { chave: chaveSessao(), valor: sessao },
  );
  await page.goto('/');

  await expect(page.getByText('Esta conta Google não foi cadastrada pelo mestre.')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('button', { name: 'Entrar com Google' })).toBeVisible();
  await expect.poll(() => page.evaluate((chave) => window.localStorage.getItem(chave), chaveSessao())).toBeNull();
  // Depois de desconectar, o aviso continua na tela (não só pisca).
  await expect(page.getByRole('alert')).toHaveText('Esta conta Google não foi cadastrada pelo mestre.');

  // Recarregar não devolve o acesso: a sessão foi encerrada.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Entrar com Google' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toHaveCount(0);
});

test('login: jogador cadastrado entra e "Sair" volta à tela de login', async ({ page }) => {
  test.skip(!JOGADOR, 'UNI_EMAIL não configurado.');
  const sessao = await sessaoLocal(JOGADOR!);
  await page.addInitScript(
    ({ chave, valor }) => {
      if (!sessionStorage.getItem('e2e-sessao-injetada')) {
        sessionStorage.setItem('e2e-sessao-injetada', '1');
        window.localStorage.setItem(chave, JSON.stringify(valor));
      }
    },
    { chave: chaveSessao(), valor: sessao },
  );
  await page.goto('/');
  await expect(page.getByLabel('Ficha', { exact: true }).first()).toBeVisible({ timeout: 20_000 });

  await irPara(page, 'Sistema');
  await page.getByRole('button', { name: 'Sair', exact: true }).click();

  await expect(page.getByRole('button', { name: 'Entrar com Google' })).toBeVisible({ timeout: 15_000 });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Entrar com Google' })).toBeVisible();
});

import { expect, test, type BrowserContext, type Page, type WebSocketRoute } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  apagarPersonagens,
  chaveSessao,
  garantirUsuarioTeste,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';

// A mensagem enviada com o app do outro fechado, ou em segundo plano e sem
// conexão, precisa estar no Chat quando ele abre: pelo aviso do celular ou pelo ícone.
// O servidor a guarda por 12 horas (F21.2).

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = 'e2e.chat.fechado@exemplo.com';
const SUFIXO = Date.now().toString(36);

let mestre: Record<string, string>;

async function rest(caminho: string, method: string, corpo?: unknown) {
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    method,
    headers: { ...mestre, Prefer: 'return=minimal' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  expect(resposta.ok, await resposta.text()).toBeTruthy();
}

async function limpar() {
  await apagarPersonagens('nome=like.E2E Chat Fechado *', mestre);
  await rest(`usuarios_autorizados?email=eq.${JOGADOR}`, 'DELETE');
}

const campo = (pagina: Page) => pagina.getByLabel('Mensagem do chat');
const mensagem = (pagina: Page, texto: string) => pagina.locator('.chat-msg', { hasText: texto });

async function entrar(contexto: BrowserContext, email: string) {
  await contexto.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    chaveSessao(),
    JSON.stringify(await sessaoLocal(email)),
  ]);
  // Nenhum aviso de verdade sai daqui.
  await contexto.route('**/functions/v1/notify-chat', (rota) =>
    rota.request().method() === 'OPTIONS'
      ? rota.fallback()
      : rota.fulfill({ headers: { 'Access-Control-Allow-Origin': '*' }, json: { enviadas: 0 } }),
  );
}

async function abrirChat(pagina: Page) {
  await pagina.getByRole('button', { name: 'Chat', exact: true }).click();
  await expect(campo(pagina)).toBeEnabled({ timeout: 30_000 });
}

async function enviar(pagina: Page, texto: string) {
  await campo(pagina).fill(texto);
  await pagina.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(mensagem(pagina, texto)).toBeVisible();
}

test.beforeEach(async () => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  mestre = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar();
  await rest('usuarios_autorizados', 'POST', { email: JOGADOR, papel: 'jogador' });
  await garantirUsuarioTeste(JOGADOR);
  await rest('personagens', 'POST', { tipo: 'PC', nome: `E2E Chat Fechado ${SUFIXO}`, dono_email: JOGADOR });
});

test.afterEach(async () => {
  if (mestre) await limpar();
});

for (const caso of [
  { nome: 'pelo aviso do celular', endereco: '/?abrir=chat' },
  { nome: 'pelo ícone', endereco: '/' },
]) {
  test(`app fechado: a mensagem do jogador está no Chat ao abrir ${caso.nome}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const [doMestre, doJogador] = [await browser.newContext(), await browser.newContext()];
    try {
      await entrar(doMestre, MESTRE);
      await entrar(doJogador, JOGADOR);

      // O mestre já usou o app neste aparelho, e fechou.
      const antes = await doMestre.newPage();
      await antes.goto('/');
      await abrirChat(antes);
      await antes.close();

      const jogador = await doJogador.newPage();
      await jogador.goto('/');
      await abrirChat(jogador);
      const texto = `Com o app fechado ${Date.now().toString(36)}`;
      await enviar(jogador, texto);

      const depois = await doMestre.newPage();
      await depois.goto(caso.endereco);
      // Pelo ícone, o contador avisa antes de a pessoa entrar no Chat.
      if (caso.endereco === '/') await expect(depois.locator('.shell__badge')).toBeVisible();
      await abrirChat(depois);
      await expect(mensagem(depois, texto)).toHaveCount(1);
      await expect(mensagem(depois, texto).locator('.chat-msg__nome')).toHaveText(`E2E Chat Fechado ${SUFIXO}`);
      await expect(depois.locator('.shell__badge')).toHaveCount(0);

      // Já no aparelho, e lida: recarregar não repete nem volta a contar.
      const busca = depois.waitForResponse((r) => r.url().includes('/rest/v1/mensagens_chat'));
      await depois.goto('/');
      await busca;
      await expect(depois.locator('.shell__badge')).toHaveCount(0);
      await abrirChat(depois);
      await expect(mensagem(depois, texto)).toHaveCount(1);
    } finally {
      await Promise.all([doMestre.close(), doJogador.close()]);
    }
  });
}

/** O mestre com o Chat aberto, e como cortar e devolver a conexão, como o celular faz em segundo plano. */
async function mestreComCorte(contexto: BrowserContext) {
  let cortada = false;
  const abertas = new Set<WebSocketRoute>();
  const pagina = await contexto.newPage();
  await pagina.routeWebSocket(/\/realtime\/v1\/websocket/, (conexao) => {
    if (cortada) return void conexao.close({ code: 1011 });
    abertas.add(conexao);
    conexao.connectToServer();
  });
  await pagina.goto('/');
  await abrirChat(pagina);
  return {
    pagina,
    cortar: async () => {
      cortada = true;
      await Promise.all([...abertas].map((conexao) => conexao.close({ code: 1011 })));
      abertas.clear();
      await expect(campo(pagina)).toBeDisabled();
    },
    devolver: async () => {
      cortada = false;
      await expect(campo(pagina)).toBeEnabled({ timeout: 25_000 });
    },
  };
}

test('segundo plano: o Chat volta a conectar sozinho e a receber', async ({ browser }) => {
  test.setTimeout(90_000);
  const [doMestre, doJogador] = [await browser.newContext(), await browser.newContext()];
  try {
    await entrar(doMestre, MESTRE);
    await entrar(doJogador, JOGADOR);
    const { pagina, cortar, devolver } = await mestreComCorte(doMestre);
    const jogador = await doJogador.newPage();
    await jogador.goto('/');
    await abrirChat(jogador);

    // Duas quedas: a volta não vale só para a primeira.
    for (const vez of ['primeira', 'segunda']) {
      await cortar();
      await devolver();
      const texto = `Depois da ${vez} volta ${Date.now().toString(36)}`;
      await enviar(jogador, texto);
      await expect(mensagem(pagina, texto)).toHaveCount(1);
    }
  } finally {
    await Promise.all([doMestre.close(), doJogador.close()]);
  }
});

test('segundo plano: o que foi enviado durante o corte aparece na volta', async ({ browser }) => {
  test.setTimeout(90_000);
  const [doMestre, doJogador] = [await browser.newContext(), await browser.newContext()];
  try {
    await entrar(doMestre, MESTRE);
    await entrar(doJogador, JOGADOR);
    const { pagina, cortar, devolver } = await mestreComCorte(doMestre);
    await cortar();

    const jogador = await doJogador.newPage();
    await jogador.goto('/');
    await abrirChat(jogador);
    const texto = `Em segundo plano ${Date.now().toString(36)}`;
    await enviar(jogador, texto);

    await devolver();
    await expect(mensagem(pagina, texto)).toHaveCount(1);
  } finally {
    await Promise.all([doMestre.close(), doJogador.close()]);
  }
});

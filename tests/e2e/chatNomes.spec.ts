import { expect, test, type Browser, type Page } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  apagarPersonagens,
  chaveSessao,
  garantirUsuarioTeste,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { irPara } from './navegacao';

// F18.3 — chat com o nome do personagem, aviso na tela e histórico de 2 dias.
// Os jogadores e os personagens são só deste arquivo.

const MESTRE = 'unipolaris@gmail.com';
const VIVA = 'e2e.chat.viva@exemplo.com';
const SEM_VIVO = 'e2e.chat.semvivo@exemplo.com';
const NOVATO = 'e2e.chat.novato@exemplo.com';
const JOGADORES = [VIVA, SEM_VIVO, NOVATO];
const SUFIXO = Date.now().toString(36);
const LYRA = `E2E Chat Lyra ${SUFIXO}`;
const ALDRIC = `E2E Chat Aldric ${SUFIXO}`;
const CELULAR = { width: 390, height: 844 };
const HORA = 60 * 60 * 1000;

let mestre: Record<string, string>;

async function rest(caminho: string, method: string, corpo?: unknown) {
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    method,
    headers: { ...mestre, Prefer: 'return=representation' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await resposta.text();
  expect(resposta.ok, texto).toBeTruthy();
  return JSON.parse(texto || 'null') as Record<string, unknown>[];
}

async function limpar() {
  await apagarPersonagens('nome=like.E2E Chat *', mestre);
  await rest(`usuarios_autorizados?email=in.(${JOGADORES.join(',')})`, 'DELETE');
}

/** Página com a sessão pronta, sem abrir o app ainda; `quadros` são os do Realtime. */
async function preparar(browser: Browser, email: string): Promise<{ pagina: Page; quadros: string[] }> {
  const contexto = await browser.newContext({ viewport: CELULAR });
  await contexto.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    chaveSessao(),
    JSON.stringify(await sessaoLocal(email)),
  ]);
  const pagina = await contexto.newPage();
  const quadros: string[] = [];
  pagina.on('websocket', (canal) => {
    canal.on('framesent', ({ payload }) => quadros.push(String(payload)));
    canal.on('framereceived', ({ payload }) => quadros.push(String(payload)));
  });
  return { pagina, quadros };
}

const campo = (pagina: Page) => pagina.getByLabel('Mensagem do chat');

async function abrirChat(pagina: Page) {
  await pagina.goto('/');
  await irPara(pagina, 'Chat');
  await expect(campo(pagina)).toBeEnabled({ timeout: 30_000 });
}

async function enviar(pagina: Page, texto: string) {
  await campo(pagina).fill(texto);
  await pagina.getByRole('button', { name: 'Enviar' }).click();
  await expect(campo(pagina)).toHaveValue('');
}

const mensagem = (pagina: Page, texto: string) => pagina.locator('.chat-msg', { hasText: texto });

/** Põe registros direto no histórico do aparelho; `versao` só para criar o banco antigo. */
async function gravarNoAparelho(pagina: Page, registros: unknown[], versao?: number) {
  await pagina.evaluate(
    ([linhas, v]) =>
      new Promise<void>((pronto, falhou) => {
        const pedido = indexedDB.open('chat-mesa', (v as number | null) ?? undefined);
        pedido.onupgradeneeded = () => {
          const tabela = pedido.result.createObjectStore('mensagens', { keyPath: 'id' });
          tabela.createIndex('em', 'em');
          tabela.createIndex('lida', 'lida');
        };
        pedido.onerror = () => falhou(pedido.error);
        pedido.onsuccess = () => {
          const transacao = pedido.result.transaction('mensagens', 'readwrite');
          for (const linha of linhas as unknown[]) transacao.objectStore('mensagens').put(linha);
          transacao.oncomplete = () => {
            pedido.result.close();
            pronto();
          };
          transacao.onerror = () => falhou(transacao.error);
        };
      }),
    [registros, versao ?? null] as const,
  );
}

const textosNoAparelho = (pagina: Page) =>
  pagina.evaluate(
    () =>
      new Promise<string[]>((pronto, falhou) => {
        const pedido = indexedDB.open('chat-mesa');
        pedido.onerror = () => falhou(pedido.error);
        pedido.onsuccess = () => {
          const todas = pedido.result.transaction('mensagens').objectStore('mensagens').getAll();
          todas.onsuccess = () => {
            pedido.result.close();
            pronto(todas.result.map((linha: { texto: string }) => linha.texto).sort());
          };
        };
      }),
  );

test.beforeEach(async () => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  mestre = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar();
  await rest('usuarios_autorizados', 'POST', JOGADORES.map((email) => ({ email, papel: 'jogador' })));
  for (const email of JOGADORES) await garantirUsuarioTeste(email);
  const criados = await rest('personagens?select=id,nome', 'POST', [
    { tipo: 'PC', nome: LYRA, dono_email: VIVA },
    { tipo: 'PC', nome: ALDRIC, dono_email: SEM_VIVO },
  ]);
  const aldric = criados.find((pc) => pc.nome === ALDRIC)!;
  await rest(`personagens?id=eq.${aldric.id}&select=id`, 'PATCH', { ativo: false });
});

test.afterEach(async () => {
  if (mestre) await limpar();
});

test('o chat mostra o nome do personagem e "Mestre", e o e-mail não aparece nem é enviado', async ({ browser }) => {
  test.setTimeout(120_000);
  const [lyra, aldric, doMestre, novato] = await Promise.all(
    [VIVA, SEM_VIVO, MESTRE, NOVATO].map((email) => preparar(browser, email)),
  );
  try {
    await Promise.all([lyra, aldric, doMestre].map(({ pagina }) => abrirChat(pagina)));

    await enviar(lyra.pagina, 'O portão está aberto?');
    await enviar(doMestre.pagina, 'Está, mas há dois guardas.');
    await enviar(doMestre.pagina, 'Rolem Percepção.');
    await enviar(aldric.pagina, 'Volto com personagem novo.');

    // Cada um vê o nome dos outros.
    const deLyra = mensagem(doMestre.pagina, 'O portão está aberto?');
    await expect(deLyra.locator('.chat-msg__nome')).toHaveText(LYRA);
    const doChefe = mensagem(lyra.pagina, 'Está, mas há dois guardas.');
    await expect(doChefe.locator('.chat-msg__nome')).toHaveText('Mestre');
    await expect(doChefe).toHaveClass(/chat-msg--mestre/);

    // A seguinte da mesma pessoa não repete o nome.
    await expect(mensagem(lyra.pagina, 'Rolem Percepção.')).toBeVisible();
    await expect(mensagem(lyra.pagina, 'Rolem Percepção.').locator('.chat-msg__nome')).toHaveCount(0);

    // Sem personagem vivo: o nome do último, com o selo de morto.
    const deAldric = mensagem(lyra.pagina, 'Volto com personagem novo.');
    await expect(deAldric.locator('.chat-msg__nome')).toHaveText(ALDRIC);
    await expect(deAldric.getByText('Morto', { exact: true })).toBeVisible();
    await expect(mensagem(lyra.pagina, 'O portão está aberto?')).not.toContainText('Morto');

    // As próprias ficam à direita, uma vez só e sem nome.
    const propria = mensagem(lyra.pagina, 'O portão está aberto?');
    await expect(propria).toHaveCount(1);
    await expect(propria).toHaveClass(/chat-msg--propria/);
    await expect(propria.locator('.chat-msg__nome')).toHaveCount(0);

    for (const { pagina, quadros } of [lyra, aldric, doMestre]) {
      const tela = await pagina.locator('.aba-chat').innerText();
      const doChat = quadros.filter((quadro) => quadro.includes('guardas') || quadro.includes('portão'));
      expect(doChat.length).toBeGreaterThan(0);
      for (const email of [MESTRE, ...JOGADORES]) {
        expect(tela).not.toContain(email);
        for (const quadro of doChat) expect(quadro).not.toContain(email);
      }
    }

    // Quem nunca criou personagem lê, mas ainda não escreve.
    await novato.pagina.goto('/');
    await irPara(novato.pagina, 'Chat');
    await expect(novato.pagina.getByText('Crie seu personagem na aba Ficha para escrever no chat.')).toBeVisible();
    await expect(campo(novato.pagina)).toHaveCount(0);

    // O campo de escrever fica na tela, e nada passa da largura do celular.
    await expect(campo(lyra.pagina)).toBeInViewport();
    expect(await lyra.pagina.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(CELULAR.width);
  } finally {
    await Promise.all([lyra, aldric, doMestre, novato].map(({ pagina }) => pagina.context().close()));
  }
});

test('mensagem em outra aba mostra o aviso na tela, que leva ao Chat', async ({ browser }) => {
  test.setTimeout(120_000);
  const [lyra, doMestre] = await Promise.all([VIVA, MESTRE].map((email) => preparar(browser, email)));
  const aviso = lyra.pagina.locator('.aviso-chat');
  const contador = lyra.pagina.locator('.shell__badge');
  try {
    // O jogador abre o Chat só para ter certeza de que está conectado.
    await Promise.all([lyra, doMestre].map(({ pagina }) => abrirChat(pagina)));
    await irPara(lyra.pagina, 'Itens');

    await enviar(doMestre.pagina, 'Primeiro recado.');
    await expect(aviso).toContainText('Primeiro recado.');
    await expect(aviso.locator('.toast__titulo')).toHaveText('Mestre');

    // O mais novo troca o anterior, e só o começo do texto aparece.
    await enviar(doMestre.pagina, `Dez minutos de pausa. ${'Descansem. '.repeat(12)}`);
    await expect(aviso).toHaveCount(1);
    await expect(aviso).toContainText('Dez minutos de pausa.');
    await expect(aviso).toContainText('…');
    await expect(contador).toHaveText('2');

    // Some sozinho em 6 segundos; o contador fica.
    await expect(aviso).toHaveCount(0, { timeout: 9_000 });
    await expect(contador).toHaveText('2');

    // Fechar não abre o Chat; tocar no corpo abre.
    await enviar(doMestre.pagina, 'Segundo recado.');
    await aviso.getByRole('button', { name: 'Fechar notificação' }).click();
    await expect(aviso).toHaveCount(0);
    await expect(lyra.pagina.getByRole('heading', { name: 'Chat da mesa' })).toHaveCount(0);
    await enviar(doMestre.pagina, 'Voltamos.');
    await aviso.getByRole('button', { name: /Abrir o chat/ }).click();
    await expect(lyra.pagina.getByRole('heading', { name: 'Chat da mesa' })).toBeVisible();
    await expect(aviso).toHaveCount(0);
    await expect(contador).toHaveCount(0);
    await expect(mensagem(lyra.pagina, 'Voltamos.')).toBeVisible();

    // Com o Chat na tela, a mensagem entra na conversa, sem aviso; a própria também não avisa.
    await enviar(doMestre.pagina, 'Agora no chat.');
    await expect(mensagem(lyra.pagina, 'Agora no chat.')).toBeVisible();
    await expect(aviso).toHaveCount(0);
    await expect(doMestre.pagina.locator('.aviso-chat')).toHaveCount(0);
  } finally {
    await Promise.all([lyra, doMestre].map(({ pagina }) => pagina.context().close()));
  }
});

test('o histórico guarda 2 dias: a vencida sai do aparelho e do contador, e as de e-mail somem', async ({ browser }) => {
  test.setTimeout(90_000);
  const { pagina } = await preparar(browser, VIVA);
  const contador = pagina.locator('.shell__badge');
  const guardada = (texto: string, horas: number) => ({
    id: texto,
    autor: 'mestre',
    nome: 'Mestre',
    morto: false,
    texto,
    em: new Date(Date.now() - horas * HORA).toISOString(),
    lida: false,
  });
  // Só o histórico do aparelho: o que outros testes deixaram no servidor não entra na conta.
  await pagina.context().route('**/rest/v1/mensagens_chat?*', (rota) =>
    rota.fulfill({ headers: { 'Access-Control-Allow-Origin': '*' }, json: [] }),
  );
  try {
    // Aparelho que vem da versão anterior: mensagens só com o e-mail (Dexie 1 = IndexedDB 10).
    await pagina.goto('/icon.svg');
    await gravarNoAparelho(
      pagina,
      [{ id: 'antiga', de: MESTRE, texto: 'Do app antigo', em: new Date().toISOString(), lida: false }],
      10,
    );
    await pagina.goto('/');
    await expect(pagina.getByRole('button', { name: 'Chat' })).toBeVisible();
    await expect.poll(() => textosNoAparelho(pagina)).toEqual([]);
    await expect(contador).toHaveCount(0);

    // Ao abrir o app: a de 49 horas sai, a de ontem fica.
    await gravarNoAparelho(pagina, [guardada('Venceu', 49), guardada('De ontem', 24), guardada('Quase', 47.5)]);
    await pagina.clock.install();
    await pagina.reload();
    await expect(contador).toHaveText('2');
    await expect.poll(() => textosNoAparelho(pagina)).toEqual(['De ontem', 'Quase']);

    // De hora em hora, com o app aberto: a que venceu nesse meio-tempo também sai.
    await pagina.clock.fastForward(HORA + 1000);
    await expect(contador).toHaveText('1');
    await expect.poll(() => textosNoAparelho(pagina)).toEqual(['De ontem']);

    await irPara(pagina, 'Chat');
    await expect(mensagem(pagina, 'De ontem')).toBeVisible();
    await expect(pagina.locator('.chat-msg')).toHaveCount(1);
    await expect(contador).toHaveCount(0);

    // Todas vencidas, com o Chat na tela: a conversa fica vazia.
    await pagina.clock.fastForward(24 * HORA);
    await expect(pagina.getByText('Nenhuma mensagem nos últimos 2 dias.')).toBeVisible();
    expect(await textosNoAparelho(pagina)).toEqual([]);
  } finally {
    await pagina.context().close();
  }
});

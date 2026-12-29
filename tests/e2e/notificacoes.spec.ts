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
import { escolherPersonagem, irPara } from './navegacao';

// F18.1, F18.2 e F17.10 — aviso de sessão marcada, lembrete, aviso de familiar, cartão "Próxima sessão",
// Sistema > Notificações e o toque no aviso. O envio de verdade só dá para conferir no
// aparelho: aqui a função notify-sessao é trocada por uma que faz a mesma chamada
// ao banco, com o login de quem pediu, e não envia nada.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = 'e2e.notificacoes@exemplo.com';
const SUFIXO = Date.now().toString(36);
const TITULO = `E2E Aviso ${SUFIXO}`;
const CELULAR = { width: 390, height: 844 };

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
  await rest('guias_sessao?titulo=like.E2E Aviso *', 'DELETE');
  await apagarPersonagens('nome=like.E2E Notificada *', mestre);
  await rest(`usuarios_autorizados?email=eq.${JOGADOR}`, 'DELETE');
}

async function preparar(browser: Browser, email: string): Promise<Page> {
  const contexto = await browser.newContext({ viewport: CELULAR });
  await contexto.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    chaveSessao(),
    JSON.stringify(await sessaoLocal(email)),
  ]);
  const pagina = await contexto.newPage();
  pagina.setDefaultTimeout(15_000);
  return pagina;
}

/** `irPara` não espera o menu do celular aparecer. */
async function abrirSistema(pagina: Page) {
  await expect(pagina.getByRole('button', { name: 'Mais opções' })).toBeVisible();
  await irPara(pagina, 'Sistema');
}

const semRolagemLateral = (pagina: Page) =>
  pagina.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.beforeEach(async () => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  mestre = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar();
  await rest('usuarios_autorizados', 'POST', { email: JOGADOR, papel: 'jogador' });
  await garantirUsuarioTeste(JOGADOR);
  await rest('personagens?select=id', 'POST', {
    tipo: 'PC',
    nome: `E2E Notificada ${SUFIXO}`,
    dono_email: JOGADOR,
  });
});

test.afterEach(async () => {
  if (mestre) await limpar();
});

test('o mestre marca, avisa, muda e desliga a sessão; o jogador vê só o cartão', async ({ browser }) => {
  test.setTimeout(150_000);
  const [doMestre, doJogador] = await Promise.all([MESTRE, JOGADOR].map((email) => preparar(browser, email)));
  const pedidos: Record<string, unknown>[] = [];
  await doMestre.route('**/functions/v1/notify-sessao', async (rota) => {
    if (rota.request().method() === 'OPTIONS') return rota.fallback();
    const pedido = rota.request().postDataJSON() as Record<string, unknown>;
    pedidos.push(pedido);
    const resposta = await fetch(`${SUPABASE_URL}/rest/v1/rpc/registrar_aviso_sessao`, {
      method: 'POST',
      headers: { ...headersRest(''), Authorization: rota.request().headers().authorization },
      body: JSON.stringify({
        p_guia: pedido.guia_id,
        p_mudanca: pedido.mudanca,
        p_titulo: pedido.titulo,
        p_data: pedido.data,
        p_hora: pedido.hora,
      }),
    });
    const corpo = (await resposta.json()) as { message?: string };
    await rota.fulfill({
      status: resposta.ok ? 200 : 409,
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: resposta.ok ? { enviadas: 1 } : { erro: corpo.message },
    });
  });

  const cartao = doJogador.locator('.proxima-sessao');
  const verFicha = async () => {
    await doJogador.goto('/');
    await expect(doJogador.locator('.cabecalho-ficha').first()).toBeVisible({ timeout: 30_000 });
  };
  const detalhe = doMestre.locator('.guia-detalhe');
  const chave = detalhe.getByRole('switch', { name: 'Avisar os jogadores desta sessão' });
  const dialogo = doMestre.getByRole('dialog');

  try {
    await doMestre.goto('/');
    await irPara(doMestre, 'Guia');

    // A hora só vale com a data; sem as duas, o guia salva e fica em "Sem data".
    const novo = doMestre.locator('.guia-secao', { has: doMestre.getByRole('heading', { name: 'Novo guia' }) });
    await novo.getByLabel('Título').fill(TITULO);
    await novo.getByLabel('Hora (opcional)').fill('20:00');
    await novo.getByRole('button', { name: 'Criar guia' }).click();
    await expect(novo.getByRole('alert')).toHaveText('Preencha a data para guardar a hora.');
    await novo.getByLabel('Hora (opcional)').fill('');
    await novo.getByRole('button', { name: 'Criar guia' }).click();
    await expect(doMestre.getByRole('list', { name: 'Sem data' }).getByText(TITULO, { exact: true })).toBeVisible();

    // Parada, com a explicação ao lado.
    await expect(chave).toHaveAttribute('aria-disabled', 'true');
    await expect(detalhe).toContainText('Para avisar, preencha a data e a hora e salve.');
    await chave.click({ force: true });
    await expect(dialogo).toHaveCount(0);

    // O que está sendo escrito nas seções não se perde ao salvar a data nem ao avisar.
    const sinopse = detalhe.locator('.guia-secao', { has: doMestre.getByRole('heading', { name: 'Sinopse' }) });
    await sinopse.locator('textarea').fill('O traidor é o ferreiro.');
    await detalhe.getByLabel('Data (opcional)').fill('2030-12-28');
    await detalhe.getByLabel('Hora (opcional)').fill('20:00');
    await expect(detalhe).toContainText('Salve as mudanças para poder avisar.');
    await detalhe.getByRole('button', { name: 'Salvar' }).first().click();
    await expect(detalhe.getByText('Guia salvo.')).toBeVisible();
    await expect(
      doMestre.getByRole('list', { name: 'Guias com data' }).locator('li', { hasText: TITULO }),
    ).toContainText('28/12/2030, às 20h');

    // Salvar não avisa ninguém.
    await verFicha();
    await expect(cartao).toHaveCount(0);

    // A confirmação mostra o texto exato; cancelar não avisa.
    await chave.click();
    await expect(dialogo.locator('.popup-celular__titulo')).toHaveText(TITULO);
    await expect(dialogo.locator('.popup-celular__corpo')).toHaveText('Sábado, 28/12, às 20h');
    await dialogo.getByRole('button', { name: 'Cancelar' }).click();
    await expect(chave).not.toBeChecked();
    expect(pedidos).toEqual([]);

    await chave.click();
    await dialogo.getByRole('button', { name: 'Avisar os jogadores' }).click();
    await expect(chave).toBeChecked();
    await expect(detalhe).toContainText(/Jogadores avisados em \d{2}\/\d{2}, às \d{1,2}h/);
    await expect(sinopse.locator('textarea')).toHaveValue('O traidor é o ferreiro.');
    expect(pedidos).toHaveLength(1);
    expect(Object.keys(pedidos[0]).sort()).toEqual(['data', 'guia_id', 'hora', 'mudanca', 'titulo']);
    expect(await semRolagemLateral(doMestre)).toBe(true);

    // O jogador recebe o título, a data e a hora, e mais nada do guia.
    const recebido = doJogador.waitForResponse((r) => r.url().includes('/rpc/proxima_sessao'));
    await verFicha();
    expect(await (await recebido).json()).toEqual([{ titulo: TITULO, data: '2030-12-28', hora: '20:00:00' }]);
    await expect(cartao).toContainText('Próxima sessão');
    await expect(cartao).toContainText(TITULO);
    await expect(cartao).toContainText('Sábado, 28/12, às 20h');
    expect(await semRolagemLateral(doJogador)).toBe(true);

    // Mudou a data: o cartão muda na hora; o popup, só com "Avisar a mudança".
    await detalhe.getByLabel('Data (opcional)').fill('2030-12-29');
    await detalhe.getByLabel('Hora (opcional)').fill('19:30');
    await detalhe.getByRole('button', { name: 'Salvar' }).first().click();
    await expect(detalhe).toContainText('A data mudou depois do aviso.');
    await verFicha();
    await expect(cartao).toContainText('Domingo, 29/12, às 19h30');
    await detalhe.getByRole('button', { name: 'Avisar a mudança' }).click();
    await expect(dialogo.locator('.popup-celular__corpo')).toHaveText('Nova data: domingo, 29/12, às 19h30');
    await dialogo.getByRole('button', { name: 'Avisar a mudança' }).click();
    await expect(detalhe).toContainText('Jogadores avisados da mudança em');
    await expect(detalhe.getByRole('button', { name: 'Avisar a mudança' })).toHaveCount(0);

    // A cópia leva a data e a hora, com o aviso desligado.
    await doMestre.getByRole('button', { name: `Duplicar ${TITULO}`, exact: true }).click();
    await expect(detalhe.getByRole('heading', { name: `${TITULO} (cópia)` })).toBeVisible();
    await expect(detalhe.getByLabel('Data (opcional)')).toHaveValue('2030-12-29');
    await expect(detalhe.getByLabel('Hora (opcional)')).toHaveValue('19:30');
    await expect(chave).not.toBeChecked();

    // Tirar a hora de uma sessão avisada pede a mesma confirmação de desligar.
    await doMestre.locator('.guia-item', { hasText: TITULO }).filter({ hasNotText: '(cópia)' }).click();
    await expect(chave).toBeChecked();
    await detalhe.getByLabel('Hora (opcional)').fill('');
    await detalhe.getByRole('button', { name: 'Salvar' }).first().click();
    await expect(dialogo).toContainText('Parar de avisar esta sessão?');
    await dialogo.getByRole('button', { name: 'Manter o aviso' }).click();
    await verFicha();
    await expect(cartao).toBeVisible();

    await detalhe.getByLabel('Hora (opcional)').fill('19:30');
    await chave.click();
    await dialogo.getByRole('button', { name: 'Parar de avisar' }).click();
    await expect(detalhe).toContainText('Aviso desligado.');
    await expect(chave).not.toBeChecked();
    await verFicha();
    await expect(cartao).toHaveCount(0);
    expect(pedidos).toHaveLength(2);
  } finally {
    await Promise.all([doMestre, doJogador].map((pagina) => pagina.context().close()));
  }
});

test('o mestre escolhe o tempo do lembrete, que é refeito quando a sessão muda', async ({ browser }) => {
  test.setTimeout(90_000);
  const [guia] = await rest('guias_sessao?select=id', 'POST', { titulo: TITULO, data: '2030-12-28', hora: '20:00' });
  const guardado = async () => (await rest(`guias_sessao?id=eq.${guia.id}`, 'GET'))[0];
  const pagina = await preparar(browser, MESTRE);
  const detalhe = pagina.locator('.guia-detalhe');
  const campo = detalhe.getByLabel('Lembrete (horas antes da sessão)');
  const frase = detalhe.locator('.aviso-sessao__lembrete');
  const abrir = async () => {
    await pagina.goto('/');
    await irPara(pagina, 'Guia');
    await pagina.locator('.guia-item', { hasText: TITULO }).click();
  };
  try {
    await abrir();
    await expect(campo).toHaveValue('6');
    await expect(frase).toHaveText('Com o aviso ligado, o lembrete sai sábado, 28/12, às 14h.');

    // Fora do limite, ou pela metade, não guarda.
    for (const recusado of ['0', '73', '6.5', '']) {
      await campo.fill(recusado);
      await campo.blur();
      await expect(detalhe.getByRole('alert')).toHaveText('Digite um número inteiro de 1 a 72.');
    }
    expect((await guardado()).lembrete_horas).toBe(6);

    // Vale ao sair do campo, sem o Salvar, e passa para o dia anterior.
    await campo.fill('24');
    await campo.blur();
    await expect(detalhe.getByText('Lembrete salvo.')).toBeVisible();
    await expect(detalhe.getByRole('alert')).toHaveCount(0);
    await expect(frase).toHaveText('Com o aviso ligado, o lembrete sai sexta, 27/12, às 20h.');
    expect((await guardado()).lembrete_horas).toBe(24);

    // A confirmação do aviso diz quando ele sai.
    const chave = detalhe.getByRole('switch', { name: 'Avisar os jogadores desta sessão' });
    const dialogo = pagina.getByRole('dialog');
    await chave.click();
    await expect(dialogo).toContainText('Lembrete automático: sexta, 27/12, às 20h (24 horas antes).');
    await dialogo.getByRole('button', { name: 'Cancelar' }).click();

    // Avisada: o banco marca a hora, e mudar o tempo não pede confirmação.
    const aviso = { aviso_em: new Date().toISOString(), aviso_data: '2030-12-28', aviso_hora: '20:00' };
    await rest(`guias_sessao?id=eq.${guia.id}`, 'PATCH', aviso);
    await abrir();
    await expect(frase).toHaveText('O lembrete sai sexta, 27/12, às 20h.');
    await campo.fill('2');
    await campo.press('Enter');
    await expect(frase).toHaveText('O lembrete sai sábado, 28/12, às 18h.');
    await expect(dialogo).toHaveCount(0);
    expect(await semRolagemLateral(pagina)).toBe(true);

    // A cópia leva o tempo.
    await pagina.getByRole('button', { name: `Duplicar ${TITULO}`, exact: true }).click();
    await expect(detalhe.getByRole('heading', { name: `${TITULO} (cópia)` })).toBeVisible();
    await expect(campo).toHaveValue('2');

    // Depois que sai, a frase toma o lugar do campo; mudar a hora refaz.
    await rest(`guias_sessao?id=eq.${guia.id}`, 'PATCH', { lembrete_em: '2030-12-28T21:00:00Z' });
    await pagina.goto('/');
    await irPara(pagina, 'Guia');
    await pagina.locator('.guia-item', { hasText: TITULO }).filter({ hasNotText: '(cópia)' }).click();
    await expect(frase).toHaveText('O lembrete saiu sábado, 28/12, às 18h.');
    await expect(campo).toHaveCount(0);
    await detalhe.getByLabel('Hora (opcional)').fill('21:00');
    await detalhe.getByRole('button', { name: 'Salvar' }).first().click();
    await expect(frase).toHaveText('O lembrete sai sábado, 28/12, às 19h.');
    await expect(campo).toHaveValue('2');

    // A sessão perto demais: a tela diz que não há lembrete.
    const daquiAUmaHora = new Date(Date.now() + 3_600_000 - 3 * 3_600_000).toISOString();
    await detalhe.getByLabel('Data (opcional)').fill(daquiAUmaHora.slice(0, 10));
    await detalhe.getByLabel('Hora (opcional)').fill(daquiAUmaHora.slice(11, 16));
    await detalhe.getByRole('button', { name: 'Salvar' }).first().click();
    await expect(frase).toHaveText('Sem lembrete: a sessão começa em menos de 2 horas.');

    // Desligar o aviso cancela o lembrete.
    await chave.click();
    await expect(dialogo).toContainText('e o lembrete é cancelado');
    await dialogo.getByRole('button', { name: 'Parar de avisar' }).click();
    await expect(detalhe).toContainText('Aviso desligado.');
    expect((await guardado()).lembrete_sai_em).toBeNull();
  } finally {
    await pagina.context().close();
  }
});

test('Sistema > Notificações: a chave do aparelho e uma por assunto', async ({ browser }) => {
  test.setTimeout(90_000);
  const [doMestre, doJogador] = await Promise.all([MESTRE, JOGADOR].map((email) => preparar(browser, email)));
  const endpoint = `https://exemplo.com/push/${SUFIXO}`;
  // O Chromium dos testes nega a permissão e não fala com o serviço de push: as
  // duas respostas são de mentira.
  await doJogador.addInitScript((endereco) => {
    let permissao: NotificationPermission = 'default';
    Object.defineProperty(Notification, 'permission', { get: () => permissao });
    Notification.requestPermission = async () => (permissao = 'granted');
    let inscricao: unknown = null;
    PushManager.prototype.getSubscription = async () => inscricao as PushSubscription | null;
    PushManager.prototype.subscribe = async () => {
      inscricao = {
        endpoint: endereco,
        toJSON: () => ({ endpoint: endereco, keys: { p256dh: 'chave', auth: 'segredo' } }),
        unsubscribe: async () => {
          inscricao = null;
          return true;
        },
      };
      return inscricao as PushSubscription;
    };
  }, endpoint);
  const secao = (pagina: Page) => pagina.locator('.notificacoes');
  const chave = (pagina: Page, nome: string) => secao(pagina).getByRole('switch', { name: nome, exact: true });
  const jogador = headersRest(String((await sessaoLocal(JOGADOR)).access_token));
  const lerComoJogador = async (caminho: string) =>
    (await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, { headers: jogador })).json();

  try {
    await doJogador.goto('/');
    await abrirSistema(doJogador);
    await expect(secao(doJogador).getByRole('switch')).toHaveCount(5);
    for (const nome of ['Sessão marcada', 'Lembrete da sessão', 'Novo familiar', 'Chat']) {
      await expect(chave(doJogador, nome)).toBeChecked();
    }

    // A escolha vale na hora e continua depois de recarregar.
    await chave(doJogador, 'Sessão marcada').click();
    await expect(secao(doJogador)).toContainText('Preferência salva.');
    const escolhas = () =>
      lerComoJogador(
        'preferencias_usuario?select=notificacoes_sessao,notificacoes_lembrete,notificacoes_familiar,notificacoes_chat',
      );
    const ligadas = { notificacoes_lembrete: true, notificacoes_familiar: true, notificacoes_chat: true };
    expect(await escolhas()).toEqual([{ ...ligadas, notificacoes_sessao: false }]);
    await chave(doJogador, 'Lembrete da sessão').click();
    await expect
      .poll(escolhas)
      .toEqual([{ ...ligadas, notificacoes_sessao: false, notificacoes_lembrete: false }]);
    await chave(doJogador, 'Novo familiar').click();
    await expect.poll(escolhas).toEqual([
      { notificacoes_sessao: false, notificacoes_lembrete: false, notificacoes_familiar: false, notificacoes_chat: true },
    ]);

    // O aparelho: ligar grava a inscrição; desligar tira.
    const aparelho = chave(doJogador, 'Receber notificações neste aparelho');
    await expect(aparelho).not.toBeChecked();
    await aparelho.click();
    await expect(aparelho).toBeChecked();
    await expect(secao(doJogador)).toContainText('Este aparelho recebe os avisos escolhidos abaixo.');
    expect(await lerComoJogador('inscricoes_push?select=endpoint')).toEqual([{ endpoint }]);
    await aparelho.click();
    await expect(aparelho).not.toBeChecked();
    expect(await lerComoJogador('inscricoes_push?select=endpoint')).toEqual([]);
    expect(await semRolagemLateral(doJogador)).toBe(true);

    await doJogador.reload();
    await abrirSistema(doJogador);
    await expect(chave(doJogador, 'Sessão marcada')).toBeEnabled();
    await expect(chave(doJogador, 'Sessão marcada')).not.toBeChecked();
    await expect(chave(doJogador, 'Lembrete da sessão')).not.toBeChecked();
    await expect(chave(doJogador, 'Novo familiar')).not.toBeChecked();
    await expect(chave(doJogador, 'Chat')).toBeChecked();

    // A chave do aparelho saiu do Chat.
    await doJogador.getByRole('button', { name: 'Chat', exact: true }).click();
    await expect(doJogador.getByLabel('Mensagem do chat')).toBeVisible();
    await expect(doJogador.getByText('Receber notificações neste aparelho')).toHaveCount(0);

    // O mestre não recebe aviso de sessão.
    await doMestre.goto('/');
    await abrirSistema(doMestre);
    await expect(secao(doMestre).getByRole('switch')).toHaveCount(2);
    await expect(chave(doMestre, 'Chat')).toBeVisible();
    await expect(secao(doMestre)).toContainText('Os avisos de sessão vão para os jogadores');
  } finally {
    await Promise.all([doMestre, doJogador].map((pagina) => pagina.context().close()));
  }
});

test('o aviso mostra o que o servidor mandou, e o toque abre a aba certa', async ({ browser }) => {
  test.setTimeout(90_000);
  const pagina = await preparar(browser, JOGADOR);
  const conversa = pagina.getByRole('heading', { name: 'Chat da mesa' });
  const abaFamiliares = pagina.getByRole('tab', { name: 'Familiares' });
  const familiar = `E2E Notificada Brasa ${SUFIXO}`;
  const cartao = pagina.getByRole('button', { name: `Abrir a ficha de ${familiar}` });
  try {
    // App fechado: a notificação abre o endereço com a aba, que depois some dele.
    await pagina.goto('/?abrir=chat');
    await expect(conversa).toBeVisible({ timeout: 30_000 });
    expect(new URL(pagina.url()).search).toBe('');

    // O service worker de notificações, com um push de verdade para ele.
    const servico = pagina.context().waitForEvent('serviceworker', (sw) => sw.url().endsWith('/push-sw.js'));
    await pagina.evaluate(() => navigator.serviceWorker.register('/push-sw.js', { scope: '/push/' }));
    const sw = await servico;
    // O Chromium dos testes nega as notificações: guarda o que seria mostrado.
    const mostrada = (dados: unknown) =>
      sw.evaluate(async (conteudo) => {
        const escopo = self as unknown as {
          registration: ServiceWorkerRegistration;
          dispatchEvent: (evento: Event) => boolean;
          PushEvent: new (tipo: string, dados: { data: string }) => Event;
        };
        return new Promise((pronto) => {
          escopo.registration.showNotification = async (titulo, opcoes) => {
            const { body, tag, data } = opcoes ?? {};
            pronto({ titulo, corpo: body, tag, destino: data.destino });
          };
          escopo.dispatchEvent(new escopo.PushEvent('push', { data: JSON.stringify(conteudo) }));
        });
      }, dados);
    // A `tag` por assunto é o que faz o aviso novo tomar o lugar do anterior.
    expect(
      await mostrada({ titulo: 'Torre', corpo: 'Sábado, 28/12, às 20h', assunto: 'sessao', destino: 'ficha' }),
    ).toEqual({ titulo: 'Torre', corpo: 'Sábado, 28/12, às 20h', tag: 'sessao', destino: 'ficha' });
    // O formato da função antiga, até a nova ser publicada.
    expect(await mostrada({ title: 'UniPolaris', body: 'Nova mensagem no chat' })).toEqual({
      titulo: 'UniPolaris',
      corpo: 'Nova mensagem no chat',
      tag: 'chat',
      destino: 'chat',
    });

    // Toque com o app aberto: a página troca de aba, sem recarregar.
    const tocar = (destino: string) =>
      sw.evaluate((aba) => {
        const escopo = self as unknown as {
          dispatchEvent: (evento: Event) => boolean;
          ExtendableEvent: new (tipo: string) => Event;
        };
        const notification = { close: () => {}, data: { destino: aba } };
        escopo.dispatchEvent(Object.assign(new escopo.ExtendableEvent('notificationclick'), { notification }));
      }, destino);
    await tocar('ficha');
    await expect(pagina.locator('.cabecalho-ficha').first()).toBeVisible();
    await expect(conversa).toHaveCount(0);
    await tocar('chat');
    await expect(conversa).toBeVisible();

    // O aviso de familiar abre a sub-aba, com o familiar que a ficha ainda não conhecia.
    await tocar('ficha');
    await expect(pagina.locator('.cabecalho-ficha').first()).toBeVisible();
    await expect(abaFamiliares).toHaveCount(0);
    const [pc] = await rest(`personagens?select=id&dono_email=eq.${JOGADOR}`, 'GET');
    await rest('rpc/criar_familiar', 'POST', { p_nome: familiar, p_vinculado_a: pc.id, p_afinidade: 5 });
    await tocar('familiares');
    await expect(cartao).toBeVisible();
    await expect(abaFamiliares).toHaveAttribute('aria-selected', 'true');

    // Dali em diante a pessoa navega como quer: voltar à Ficha não repete o pedido.
    await pagina.getByRole('button', { name: 'Chat', exact: true }).click();
    await expect(conversa).toBeVisible();
    await pagina.getByRole('button', { name: 'Ficha', exact: true }).click();
    await expect(abaFamiliares).toHaveAttribute('aria-selected', 'false');

    // E com o app fechado.
    await pagina.goto('/?abrir=familiares');
    await expect(cartao).toBeVisible({ timeout: 30_000 });
    expect(new URL(pagina.url()).search).toBe('');
  } finally {
    await pagina.context().close();
  }
});

test('ligar um familiar a um PC pede o aviso do jogador; a um NPC, não', async ({ browser }) => {
  test.setTimeout(90_000);
  const [pc, brasa, olmo] = [`E2E Notificada ${SUFIXO}`, `E2E Notificada Brasa ${SUFIXO}`, `E2E Notificada Olmo ${SUFIXO}`];
  const [criado] = await rest('personagens?select=id', 'POST', { tipo: 'NPC', nome: brasa, dono_email: null });
  const pagina = await preparar(browser, MESTRE);
  const pedidos: unknown[] = [];
  let status = 200;
  await pagina.route('**/functions/v1/notify-familiar', async (rota) => {
    if (rota.request().method() === 'OPTIONS') return rota.fallback();
    pedidos.push(rota.request().postDataJSON());
    await rota.fulfill({ status, headers: { 'Access-Control-Allow-Origin': '*' }, json: { enviadas: 1 } });
  });
  const dialogo = pagina.getByRole('dialog');
  const confirmar = async (botao: string, frase: string) => {
    await dialogo.getByRole('button', { name: botao, exact: true }).click();
    await expect(pagina.getByText(frase)).toBeVisible();
  };
  try {
    await pagina.goto('/');
    await pagina.getByRole('tab', { name: 'Familiares' }).click();

    await pagina.getByRole('button', { name: 'Ligar personagem' }).click();
    await escolherPersonagem(dialogo.getByRole('combobox', { name: 'Personagem' }), brasa);
    await escolherPersonagem(dialogo.getByRole('combobox', { name: 'Ligar a' }), pc);
    await confirmar('Ligar', `${brasa} agora é familiar de ${pc}.`);
    // Vai só o id: os nomes e quem recebe, o servidor lê do banco.
    await expect.poll(() => pedidos).toEqual([{ familiar_id: criado.id }]);

    // Familiar de um NPC: ninguém é avisado.
    await pagina.getByRole('button', { name: 'Novo familiar' }).click();
    await dialogo.getByLabel('Nome do familiar').fill(olmo);
    await escolherPersonagem(dialogo.getByRole('combobox', { name: 'Ligar a' }), brasa);
    await confirmar('Criar e ligar', `${olmo} agora é familiar de ${brasa}.`);
    expect(pedidos).toHaveLength(1);

    // Passado para o PC, avisa; se o aviso falhar, o vínculo vale do mesmo jeito.
    status = 500;
    await pagina.getByRole('button', { name: `Passar o vínculo de ${olmo}` }).click();
    await escolherPersonagem(dialogo.getByRole('combobox', { name: 'Passar para' }), pc);
    await confirmar('Passar vínculo', `${olmo} agora está ligado a ${pc}.`);
    const [{ id: idOlmo }] = await rest(`personagens?select=id&nome=eq.${olmo}`, 'GET');
    await expect.poll(() => pedidos).toEqual([{ familiar_id: criado.id }, { familiar_id: idOlmo }]);
    await expect(pagina.getByRole('alert')).toHaveCount(0);
  } finally {
    await pagina.context().close();
  }
});

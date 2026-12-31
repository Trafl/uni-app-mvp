import { expect, test, type Page } from '@playwright/test';
import {
  chaveSessao,
  envLocal,
  garantirPcAtivo,
  semMensagensGuardadas,
  sessaoLocal,
} from './supabaseLocal';
import { irPara } from './navegacao';

// F9.1 — chat da mesa: broadcast Realtime no canal 'mesa-chat', sem
// gravação no servidor. A mensagem chega a todos os conectados.

const EMAIL_MESTRE = 'unipolaris@gmail.com';

test('chat da mesa: mensagem chega ao outro usuário em tempo real', async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const emailJogador = envLocal('UNI_EMAIL');
  test.skip(!emailJogador, 'UNI_EMAIL não configurado.');

  // Quem escreve no chat é o personagem (F18.3).
  await garantirPcAtivo(emailJogador!, 'PC de teste E2E');

  const contextoJogador = await browser.newContext();
  const paginaJogador = await contextoJogador.newPage();

  try {
    // Os dois abrem a aba Chat: o jogador primeiro, para já estar ouvindo.
    await entrarComo(paginaJogador, emailJogador!);
    await paginaJogador.goto('/');
    await paginaJogador.getByRole('button', { name: 'Chat', exact: true }).click();
    await expect(
      paginaJogador.getByRole('heading', { name: 'Chat da mesa' }),
    ).toBeVisible({ timeout: 30_000 });
    await expect(paginaJogador.getByLabel('Mensagem do chat')).toBeEnabled({
      timeout: 20_000,
    });

    const paginaMestre = await browser.newPage();
    await entrarComo(paginaMestre, EMAIL_MESTRE);
    await paginaMestre.goto('/');
    await paginaMestre.getByRole('button', { name: 'Chat', exact: true }).click();
    await expect(
      paginaMestre.getByRole('heading', { name: 'Chat da mesa' }),
    ).toBeVisible({ timeout: 30_000 });
    await expect(paginaMestre.getByLabel('Mensagem do chat')).toBeEnabled({
      timeout: 20_000,
    });

    // O mestre envia; o jogador recebe sem recarregar.
    const texto = `Mensagem E2E ${Date.now().toString(36)}`;
    await paginaMestre.getByLabel('Mensagem do chat').fill(texto);
    await paginaMestre.getByRole('button', { name: 'Enviar' }).click();

    const msgJogador = paginaJogador.locator('.chat-msg', { hasText: texto });
    await expect(msgJogador).toBeVisible({ timeout: 20_000 });
    await expect(msgJogador.locator('.chat-msg__nome')).toHaveText('Mestre');
    await expect(paginaJogador.locator('.aba-chat')).not.toContainText(EMAIL_MESTRE);

    // E o próprio mestre também vê a sua mensagem (broadcast ecoa).
    await expect(
      paginaMestre.locator('.chat-msg', { hasText: texto }),
    ).toBeVisible();

    // O jogador responde e o mestre recebe.
    await paginaJogador.getByLabel('Mensagem do chat').fill('Resposta do jogador');
    await paginaJogador.getByRole('button', { name: 'Enviar' }).click();
    await expect(
      paginaMestre.locator('.chat-msg', { hasText: 'Resposta do jogador' }),
    ).toBeVisible({ timeout: 20_000 });

    // F9.3 — com o chat fechado (outro seção da home), mensagem nova
    // acende o contador na aba Chat.
    await irPara(paginaJogador, 'Ficha');
    await paginaMestre.getByLabel('Mensagem do chat').fill('Fora do chat');
    await paginaMestre.getByRole('button', { name: 'Enviar' }).click();
    const badgeJogador = paginaJogador.locator('.shell__badge');
    await expect(badgeJogador).toHaveText('1', { timeout: 20_000 });

    // Abrir o chat zera o contador e mostra a mensagem nova.
    await paginaJogador.getByRole('button', { name: 'Chat', exact: true }).click();
    await expect(
      paginaJogador.locator('.chat-msg', { hasText: 'Fora do chat' }),
    ).toBeVisible({ timeout: 20_000 });
    await expect(badgeJogador).toHaveCount(0);

    // F9.2 — o histórico é local (Dexie): sobrevive a um recarregamento
    // sem ir ao servidor.
    await paginaJogador.reload();
    await paginaJogador.getByRole('button', { name: 'Chat', exact: true }).click();
    await expect(
      paginaJogador.locator('.chat-msg', { hasText: texto }),
    ).toBeVisible({ timeout: 20_000 });
    await expect(
      paginaJogador.locator('.chat-msg', { hasText: 'Resposta do jogador' }),
    ).toBeVisible();
    await expect(
      paginaJogador.locator('.chat-msg', { hasText: 'Fora do chat' }),
    ).toBeVisible();
  } finally {
    await contextoJogador.close();
  }
});

async function entrarComo(page: Page, email: string) {
  await semMensagensGuardadas(page.context());
  const sessao = await sessaoLocal(email);
  await page.addInitScript(
    ({ chave, valor }) => window.localStorage.setItem(chave, JSON.stringify(valor)),
    { chave: chaveSessao(), valor: sessao },
  );
}

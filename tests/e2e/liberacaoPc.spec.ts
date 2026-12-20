import { expect, test } from '@playwright/test';
import { irPara } from './navegacao';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  SENHA_E2E,
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';

// Liberação de ficha de PC (F2.20, spec 5.10): o dono marca partes da própria
// ficha para um jogador escolhido; o destinatário abre a ficha pela aba
// Relações e vê só o liberado. O destinatário é um usuário de teste fixo,
// autorizado pelo mestre via REST e cadastrado no GoTrue local.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');
const DESTINATARIO = 'e2e.destinatario@exemplo.com';
const SUFIXO = Date.now();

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

test('liberação de PC: dono libera partes e destinatário abre a ficha', async ({ browser }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

  const sessaoMestre = await sessaoLocal(MESTRE);
  const tokenMestre = String(sessaoMestre.access_token);

  // Autoriza o destinatário (idempotente) e garante o usuário no GoTrue local.
  const autorizacao = await fetch(`${SUPABASE_URL}/rest/v1/usuarios_autorizados`, {
    method: 'POST',
    headers: { ...headersRest(tokenMestre), Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ email: DESTINATARIO, papel: 'jogador' }),
  });
  expect(autorizacao.ok, await autorizacao.text()).toBeTruthy();
  await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: CHAVE_PUBLICA!, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: DESTINATARIO, password: SENHA_E2E }),
  });

  // Limpa restos de execuções anteriores antes de semear.
  await fetch(`${SUPABASE_URL}/rest/v1/personagens?nome=like.E2E PC Destino*`, {
    method: 'DELETE',
    headers: headersRest(tokenMestre),
  });
  await fetch(`${SUPABASE_URL}/rest/v1/personagens?nome=like.PC de teste liberação*`, {
    method: 'DELETE',
    headers: headersRest(tokenMestre),
  });

  // O destinatário cria o próprio PC via REST (política: PC próprio ativo).
  const sessaoDestino = await sessaoLocal(DESTINATARIO);
  const tokenDestino = String(sessaoDestino.access_token);
  const pcResposta = await fetch(`${SUPABASE_URL}/rest/v1/personagens`, {
    method: 'POST',
    headers: { ...headersRest(tokenDestino), Prefer: 'return=representation' },
    body: JSON.stringify({
      tipo: 'PC',
      nome: `E2E PC Destino ${SUFIXO}`,
      dono_email: DESTINATARIO,
      ativo: true,
    }),
  });
  const corpoPc = await pcResposta.text();
  expect(pcResposta.ok, corpoPc).toBeTruthy();
  const [pcDestino] = JSON.parse(corpoPc) as { id: string }[];

  try {
    // Dono (UNI_EMAIL): abre a própria ficha e libera partes para o destinatário.
    const contextoDono = await browser.newContext();
    await injetarSessao(contextoDono, JOGADOR!);
    const paginaDono = await contextoDono.newPage();
    await paginaDono.goto('/');

    const formCriacao = paginaDono.locator('#nome-personagem');
    const nomeFicha = paginaDono.locator('.cabecalho-ficha__nome');
    await expect(formCriacao.or(nomeFicha).first()).toBeVisible();
    if (await formCriacao.isVisible()) {
      await formCriacao.fill('PC de teste liberação');
      await paginaDono.getByRole('button', { name: 'Criar ficha' }).click();
    }
    // A liberação do PC fica na sub-aba Versões (pedido do dono, 20/12/2026).
    await expect(nomeFicha).toBeVisible();
    const painelLiberacao = paginaDono.getByRole('heading', { name: 'Liberação da ficha' });
    await expect(painelLiberacao).toHaveCount(0);
    await paginaDono.getByRole('tab', { name: 'Versões' }).click();
    await expect(painelLiberacao).toBeVisible();

    // Painel de liberação: adiciona o destinatário pelo e-mail.
    await paginaDono.getByLabel('E-mail do jogador').fill(DESTINATARIO);
    await paginaDono.getByRole('button', { name: 'Liberar para jogador' }).click();
    await expect(paginaDono.getByText(DESTINATARIO)).toBeVisible();

    // Marca a parte de atributos e cálculo.
    const campoAtributos = paginaDono.getByLabel(/Atributos e cálculo/);
    await campoAtributos.click();
    await expect(campoAtributos).toBeChecked();

    // Relaciona a própria ficha ao PC do destinatário.
    // No celular e no tablet, Relações fica no menu Mais.
    await irPara(paginaDono, 'Relações');
    const formulario = paginaDono.locator('.relacao-nova');
    await formulario.getByLabel('Relacionar com').selectOption({
      label: `E2E PC Destino ${SUFIXO} (PC)`,
    });
    await paginaDono.getByRole('button', { name: 'Adicionar relação' }).click();

    // O dono não é destinatário da liberação: para ele não há "Ver ficha".
    const item = paginaDono.locator('.aba-relacoes__item', {
      hasText: `E2E PC Destino ${SUFIXO}`,
    });
    await expect(item).toBeVisible();
    await expect(item.getByRole('button', { name: 'Ver ficha' })).toHaveCount(0);
    await contextoDono.close();

    // O acesso do destinatário é pela ficha do DONO, aberta na aba Relações do
    // PC do destinatário — então semeamos a relação recíproca via REST.
    const pcsDono = (await (
      await fetch(
        `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(JOGADOR!)}&ativo=eq.true&select=id`,
        { headers: headersRest(tokenMestre) },
      )
    ).json()) as { id: string }[];
    const pcDonoId = pcsDono[0]?.id;
    expect(pcDonoId, 'PC ativo do dono não encontrado').toBeTruthy();

    const relacao = await fetch(`${SUPABASE_URL}/rest/v1/relacoes`, {
      method: 'POST',
      headers: headersRest(tokenDestino),
      body: JSON.stringify({
        personagem_id: pcDestino.id,
        alvo_id: pcDonoId,
        afinidade: 5,
      }),
    });
    expect(relacao.ok, await relacao.text()).toBeTruthy();

    // Destinatário: abre a ficha do dono pela aba Relações e vê os atributos.
    const contextoDestino = await browser.newContext();
    await injetarSessao(contextoDestino, DESTINATARIO);
    const paginaDestino = await contextoDestino.newPage();
    await paginaDestino.goto('/');
    await expect(
      paginaDestino.getByRole('heading', { name: 'Passivos' }),
    ).toBeVisible({ timeout: 15000 });
    await irPara(paginaDestino, 'Relações');

    const itemDestino = paginaDestino.locator('.aba-relacoes__item').first();
    await expect(itemDestino).toBeVisible();
    await itemDestino.getByRole('button', { name: 'Ver ficha' }).click();

    // A parte "atributos" foi a única marcada: a ficha abre com atributos,
    // cálculo e poder total, sem seções/anotações (o PC do dono pode nem ter).
    await expect(paginaDestino.getByRole('heading', { name: 'Atributos' })).toBeVisible();
    await expect(paginaDestino.getByRole('cell', { name: 'Poder total' })).toBeVisible();

    await contextoDestino.close();
  } finally {
    // Limpeza: o mestre apaga os PCs de teste; relações e liberações caem em cascata.
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/personagens?nome=like.E2E PC Destino*`, {
        method: 'DELETE',
        headers: headersRest(tokenMestre),
      });
      await fetch(`${SUPABASE_URL}/rest/v1/personagens?nome=like.PC de teste liberação*`, {
        method: 'DELETE',
        headers: headersRest(tokenMestre),
      });
      // A liberação fica no PC do dono (que não é apagado): revoga direto.
      await fetch(
        `${SUPABASE_URL}/rest/v1/liberacoes_pc?jogador_email=eq.${encodeURIComponent(DESTINATARIO)}`,
        { method: 'DELETE', headers: headersRest(tokenMestre) },
      );
    } catch {
      // Limpeza best-effort.
    }
  }
});

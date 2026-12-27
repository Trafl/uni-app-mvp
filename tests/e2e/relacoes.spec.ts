import { expect, test } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { escolherPersonagem, irPara } from './navegacao';

// Tela de relações (F5.2): o jogador relaciona a própria ficha a um NPC
// liberado, vê nome/ícone/afinidade e edita; NPC não liberado não aparece
// como alvo. NPCs de teste semeados e removidos via REST do mestre.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');
const SUFIXO = Date.now();

test('relações: jogador adiciona, vê e edita relação com NPC liberado', async ({ browser }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

  const sessaoMestre = await sessaoLocal(MESTRE);
  const tokenMestre = String(sessaoMestre.access_token);

  // Semeia um NPC liberado e um não liberado como alvos possíveis.
  for (const npc of [
    { tipo: 'NPC', nome: `E2E Alvo Liberado ${SUFIXO}`, liberado_ao_jogador: true },
    { tipo: 'NPC', nome: `E2E Alvo Oculto ${SUFIXO}`, liberado_ao_jogador: false },
  ]) {
    const resposta = await fetch(`${SUPABASE_URL}/rest/v1/personagens?select=id,nome`, {
      method: 'POST',
      headers: { ...headersRest(tokenMestre), Prefer: 'return=representation' },
      body: JSON.stringify(npc),
    });
    expect(resposta.ok, await resposta.text()).toBeTruthy();
  }

  try {
    const contexto = await browser.newContext();
    const sessao = await sessaoLocal(JOGADOR!);
    await contexto.addInitScript(
      ([chave, valor]) => window.localStorage.setItem(chave, valor),
      [chaveSessao(), JSON.stringify(sessao)],
    );
    const pagina = await contexto.newPage();
    await pagina.goto('/');
    await expect(pagina.getByLabel('Ficha', { exact: true }).first()).toBeVisible();

    // Garante um PC ativo: espera o formulário de criação ou a ficha carregar.
    const formCriacao = pagina.locator('#nome-personagem');
    const passivos = pagina.getByRole('heading', { name: 'Passivos' });
    await expect(formCriacao.or(passivos).first()).toBeVisible();
    if (await formCriacao.isVisible()) {
      await formCriacao.fill('PC de teste relações');
      await pagina.getByRole('button', { name: 'Criar ficha' }).click();
      await expect(passivos).toBeVisible();
    }

    await irPara(pagina, 'Relações');
    await expect(pagina.getByRole('heading', { name: 'Relações' })).toBeVisible();

    // O seletor de alvo mostra o NPC liberado e esconde o não liberado.
    const formulario = pagina.locator('.relacao-nova');
    const seletorAlvo = formulario.getByLabel('Relacionar com');
    await seletorAlvo.fill(String(SUFIXO));
    await expect(pagina.getByRole('listbox').getByRole('option')).toHaveCount(1);
    await expect(pagina.getByRole('listbox').getByRole('option')).toContainText(`E2E Alvo Liberado ${SUFIXO}`);

    // Adiciona a relação com afinidade 7 e nota.
    await escolherPersonagem(seletorAlvo, `E2E Alvo Liberado ${SUFIXO}`);
    await formulario.getByLabel('Afinidade').selectOption('7');
    await formulario.getByLabel('Nota curta').fill('amigo de farra');
    await pagina.getByRole('button', { name: 'Adicionar relação' }).click();

    const item = pagina.locator('.aba-relacoes__item', { hasText: `E2E Alvo Liberado ${SUFIXO}` });
    const afinidade = item.locator('.aba-relacoes__afinidade');
    await expect(item).toBeVisible();
    // Corações pixel (UI.7): sem emoji; a afinidade vem no nome acessível.
    await expect(afinidade).toHaveAttribute('aria-label', 'Afinidade 7 de 10');
    await expect(afinidade.locator('.aba-relacoes__coracao--cheio')).toHaveCount(7);
    await expect(afinidade.locator('.aba-relacoes__coracao--vazio')).toHaveCount(3);
    await expect(afinidade.locator('svg.icone-pixel')).toHaveCount(10);
    await expect(item.getByText('amigo de farra')).toBeVisible();

    // F5.3: mestre fica ouvindo os canais afinidade:<id> desde antes da
    // alteração; o aviso deve chegar só a ele, como toast temporário.
    const contextoMestre = await browser.newContext();
    const sessaoMestrePagina = await sessaoLocal(MESTRE);
    await contextoMestre.addInitScript(
      ([chave, valor]) => window.localStorage.setItem(chave, valor),
      [chaveSessao(), JSON.stringify(sessaoMestrePagina)],
    );
    const paginaMestre = await contextoMestre.newPage();
    await paginaMestre.goto('/');
    await expect(paginaMestre.getByRole('button', { name: 'Cadastrar jogador' }).or(paginaMestre.getByRole('button', { name: 'Fichas' })).first()).toBeVisible();

    // Edita a afinidade para 3.
    await item.getByRole('button', { name: 'Editar' }).click();
    await item.getByLabel('Afinidade (1 a 10)').fill('3');
    await item.getByRole('button', { name: 'Salvar' }).click();
    await expect(afinidade).toHaveAttribute('aria-label', 'Afinidade 3 de 10');
    await expect(afinidade.locator('.aba-relacoes__coracao--cheio')).toHaveCount(3);

    // O mestre recebe "<PC> diminuiu em 4 corações com <NPC>." em tempo real.
    await expect(
      paginaMestre.getByText(new RegExp(`diminuiu em 4 ${'corações'} com E2E Alvo Liberado ${SUFIXO}`)),
    ).toBeVisible({ timeout: 20000 });

    await paginaMestre.close();
    await contextoMestre.close();
    await contexto.close();
  } finally {
    // Limpeza: só o mestre apaga NPC; o filtro por nome cobre restos de falhas.
    try {
      const sessaoLimpeza = await sessaoLocal(MESTRE);
      await fetch(`${SUPABASE_URL}/rest/v1/personagens?nome=like.E2E Alvo*`, {
        method: 'DELETE',
        headers: headersRest(String(sessaoLimpeza.access_token)),
      });
    } catch {
      // Sem token, não há o que limpar.
    }
  }
});

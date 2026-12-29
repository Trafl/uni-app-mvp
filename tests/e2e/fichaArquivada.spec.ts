import { expect, test } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  apagarPersonagens,
  chaveSessao,
  envLocal,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { escolherPersonagem } from './navegacao';

// Ficha arquivada (F2.21): o PC inativo fica inteiro e só leitura para todos
// os jogadores, sem liberação e sem notas do mestre. O jogador abre pela aba
// Relações; o PC de teste é criado e arquivado pelo mestre via REST.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');
const DONO_ARQUIVADO = 'e2e.arquivado@exemplo.com';
const SUFIXO = Date.now();

test('ficha arquivada: qualquer jogador abre inteira pela aba Relações', async ({ browser }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

  const sessaoMestre = await sessaoLocal(MESTRE);
  const tokenMestre = String(sessaoMestre.access_token);

  // Autoriza o dono do PC arquivado (não precisa de login próprio).
  const autorizacao = await fetch(`${SUPABASE_URL}/rest/v1/usuarios_autorizados`, {
    method: 'POST',
    headers: { ...headersRest(tokenMestre), Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ email: DONO_ARQUIVADO, papel: 'jogador' }),
  });
  expect(autorizacao.ok, await autorizacao.text()).toBeTruthy();

  // Limpa restos de execuções anteriores.
  await apagarPersonagens('nome=like.E2E PC Arquivado*', headersRest(tokenMestre));

  // Mestre cria o PC ativo e o arquiva em seguida.
  const nomePc = `E2E PC Arquivado ${SUFIXO}`;
  const pcResposta = await fetch(`${SUPABASE_URL}/rest/v1/personagens?select=id,nome`, {
    method: 'POST',
    headers: { ...headersRest(tokenMestre), Prefer: 'return=representation' },
    body: JSON.stringify({
      tipo: 'PC',
      nome: nomePc,
      dono_email: DONO_ARQUIVADO,
      ativo: true,
    }),
  });
  const corpoPc = await pcResposta.text();
  expect(pcResposta.ok, corpoPc).toBeTruthy();
  const [pc] = JSON.parse(corpoPc) as { id: string }[];

  // Conteúdo para provar que a ficha abre inteira.
  await fetch(`${SUPABASE_URL}/rest/v1/textos_personagem`, {
    method: 'POST',
    headers: headersRest(tokenMestre),
    body: JSON.stringify({
      personagem_id: pc.id,
      tipo: 'anotacoes',
      texto_md: 'Segredo do arquivo',
    }),
  });
  const secao = await fetch(`${SUPABASE_URL}/rest/v1/secoes`, {
    method: 'POST',
    headers: { ...headersRest(tokenMestre), Prefer: 'return=representation' },
    body: JSON.stringify({ personagem_id: pc.id, nome: 'Crônicas', ordem: 1 }),
  });
  const [secaoCriada] = (await secao.json()) as { id: string }[];
  await fetch(`${SUPABASE_URL}/rest/v1/entradas`, {
    method: 'POST',
    headers: headersRest(tokenMestre),
    body: JSON.stringify({
      secao_id: secaoCriada.id,
      titulo: 'Batalha final',
      descricao_md: 'O PC caiu aqui.',
    }),
  });
  await fetch(`${SUPABASE_URL}/rest/v1/itens`, {
    method: 'POST',
    headers: headersRest(tokenMestre),
    body: JSON.stringify({
      id: `EA${String(SUFIXO).slice(-8)}`,
      nome: 'Espada Quebrada',
      personagem_id: pc.id,
      ativo: true,
    }),
  });

  // Arquiva o PC.
  const arquivar = await fetch(`${SUPABASE_URL}/rest/v1/personagens?id=eq.${pc.id}`, {
    method: 'PATCH',
    headers: headersRest(tokenMestre),
    body: JSON.stringify({ ativo: false }),
  });
  expect(arquivar.ok, await arquivar.text()).toBeTruthy();

  try {
    // Jogador sem nenhuma liberação para esse PC adiciona a relação e abre.
    const contexto = await browser.newContext();
    const sessao = await sessaoLocal(JOGADOR!);
    await contexto.addInitScript(
      ([chave, valor]) => window.localStorage.setItem(chave, valor),
      [chaveSessao(), JSON.stringify(sessao)],
    );
    const pagina = await contexto.newPage();
    await pagina.goto('/');

    const formCriacao = pagina.locator('#nome-personagem');
    const passivos = pagina.getByRole('heading', { name: 'Passivos' });
    await expect(formCriacao.or(passivos).first()).toBeVisible();
    if (await formCriacao.isVisible()) {
      await formCriacao.fill('PC de teste arquivada');
      await pagina.getByRole('button', { name: 'Criar ficha' }).click();
      await expect(passivos).toBeVisible();
    }

    await pagina.getByRole('button', { name: 'Relações' }).click();
    const formulario = pagina.locator('.relacao-nova');
    const alvo = formulario.getByLabel('Relacionar com');
    await alvo.fill(nomePc);
    await expect(pagina.getByRole('option', { name: nomePc })).toContainText('PC · morto');
    await escolherPersonagem(alvo, nomePc);
    await pagina.getByRole('button', { name: 'Adicionar relação' }).click();

    const item = pagina.locator('.aba-relacoes__item', { hasText: nomePc });
    await expect(item).toBeVisible();
    // Marca de morto no lugar do brasão de ameaça (F17.1).
    await expect(item.locator('.selo-morto')).toHaveText('Morto');
    await expect(item.locator('.brasao-ameaca')).toHaveCount(0);
    // Sem liberação nenhuma: o botão aparece porque a ficha está arquivada.
    await item.getByRole('button', { name: 'Ver ficha' }).click();

    // Cabeçalho com a marca de morto, sem nada para alterar.
    const cabecalho = pagina.locator('.cabecalho-ficha');
    await expect(cabecalho.getByRole('heading', { name: nomePc })).toBeVisible();
    await expect(cabecalho.locator('.selo-morto')).toHaveText('Morto');
    await expect(cabecalho.getByRole('textbox').or(cabecalho.getByRole('spinbutton'))).toHaveCount(0);
    await expect(pagina.getByText('Ficha arquivada: dá para ler, não para alterar.')).toBeVisible();

    // Ficha inteira: atributos/cálculo, seção, anotação e item.
    await expect(pagina.getByRole('heading', { name: 'Atributos' })).toBeVisible();
    await expect(pagina.getByRole('cell', { name: 'Poder total' })).toBeVisible();
    await expect(pagina.getByRole('heading', { name: 'Crônicas' })).toBeVisible();
    await expect(pagina.getByText('Batalha final')).toBeVisible();
    await expect(pagina.getByText('Segredo do arquivo')).toBeVisible();
    await expect(pagina.getByText('Espada Quebrada')).toBeVisible();
    // E sem as notas do mestre (que nem fazem parte desta visão).
    await expect(pagina.getByRole('heading', { name: 'Notas do mestre' })).toHaveCount(0);

    await contexto.close();
  } finally {
    try {
      // itens.personagem_id é on delete restrict: remove os itens antes.
      await fetch(`${SUPABASE_URL}/rest/v1/itens?personagem_id=eq.${pc.id}`, {
        method: 'DELETE',
        headers: headersRest(tokenMestre),
      });
      await apagarPersonagens('nome=like.E2E PC Arquivado*', headersRest(tokenMestre));
      await apagarPersonagens('nome=like.PC de teste arquivada*', headersRest(tokenMestre));
    } catch {
      // Limpeza best-effort.
    }
  }
});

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

// Campo Raça (F17.4): texto livre no painel Recursos, pílula ao lado da Classe,
// versões e leitura por outro jogador (PC liberado e PC arquivado). Os dois
// jogadores e o PC são só deste arquivo, criados e apagados pelo mestre.

const MESTRE = 'unipolaris@gmail.com';
const DONA = 'e2e.raca.dona@exemplo.com';
const LEITOR = 'e2e.raca.leitor@exemplo.com';
const LONGA = 'Descendente dos antigos dragões do norte'; // 40 letras
const NOME = `E2E Raça ${Date.now().toString(36)}`;

let mestre: Record<string, string>;
let pcId: string;

async function rest(caminho: string, method: string, corpo?: unknown) {
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    method,
    headers: { ...mestre, Prefer: 'return=representation' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await resposta.text();
  expect(resposta.ok, texto).toBeTruthy();
  return JSON.parse(texto || '[]') as Record<string, unknown>[];
}

async function limpar() {
  await apagarPersonagens('nome=like.E2E Raça *', mestre);
  await rest(`usuarios_autorizados?email=in.(${DONA},${LEITOR})`, 'DELETE');
}

async function abrir(browser: Browser, email: string, viewport?: { width: number; height: number }): Promise<Page> {
  const sessao = await sessaoLocal(email);
  const contexto = await browser.newContext(viewport ? { viewport } : {});
  await contexto.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    chaveSessao(),
    JSON.stringify(sessao),
  ]);
  const pagina = await contexto.newPage();
  await pagina.goto('/');
  return pagina;
}

test.beforeEach(async () => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  mestre = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar();
  await rest('usuarios_autorizados', 'POST', [
    { email: DONA, papel: 'jogador' },
    { email: LEITOR, papel: 'jogador' },
  ]);
  await garantirUsuarioTeste(DONA);
  await garantirUsuarioTeste(LEITOR);
  const [pc] = await rest('personagens?select=id,nome', 'POST', { tipo: 'PC', nome: NOME, dono_email: DONA, ativo: true });
  pcId = String(pc.id);
});

test.afterEach(async () => {
  if (mestre) await limpar();
});

test('raça: a jogadora escreve, vê no cabeçalho, tira e restaura pela versão', async ({ browser }) => {
  const pagina = await abrir(browser, DONA, { width: 390, height: 844 });
  const pilula = pagina.locator('.cabecalho-ficha__raca');
  const campo = pagina.getByLabel('Raça', { exact: true });
  const salvar = pagina.getByRole('button', { name: 'Salvar recursos' });

  await expect(campo).toBeVisible();
  await expect(pilula).toHaveCount(0);

  // O campo corta em 40 letras; a pílula quebra a linha e não alarga a tela.
  await campo.fill('');
  await campo.pressSequentially(`${LONGA}xyz`);
  await expect(campo).toHaveValue(LONGA);
  await salvar.click();
  await expect(pilula).toHaveText(`Raça ${LONGA}`);
  expect(await pagina.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  // Guarda a versão com a raça.
  await pagina.getByRole('tab', { name: 'Versões' }).click();
  await pagina.locator('#versao-nome').fill('Com raça');
  await pagina.getByRole('button', { name: 'Salvar versão' }).click();
  await expect(pagina.getByText('Versão salva.')).toBeVisible();

  // Só espaços = sem raça: a pílula some e o banco guarda nulo.
  await pagina.getByRole('tab', { name: 'Resumo' }).click();
  await campo.fill('   ');
  await salvar.click();
  await expect(pilula).toHaveCount(0);
  await expect(campo).toHaveValue('');
  expect(await rest(`ficha_sistema?personagem_id=eq.${pcId}&select=raca`, 'GET')).toEqual([{ raca: null }]);

  // Restaurar traz a raça de volta.
  await pagina.getByRole('tab', { name: 'Versões' }).click();
  pagina.on('dialog', (dialogo) => void dialogo.accept());
  await pagina
    .getByRole('listitem')
    .filter({ hasText: 'Com raça' })
    .getByRole('button', { name: 'Restaurar' })
    .click();
  await expect(pagina.getByText('Versão restaurada.')).toBeVisible();
  await expect(pilula).toHaveText(`Raça ${LONGA}`);
  await pagina.context().close();
});

test('raça: outro jogador lê só com os atributos liberados, e na ficha arquivada', async ({ browser }) => {
  await rest(`ficha_sistema?personagem_id=eq.${pcId}`, 'PATCH', { raca: 'Meio-elfa' });
  await rest('campos_cabecalho', 'POST', { personagem_id: pcId, chave: 'Raça', valor: 'Elfa', ordem: 0 });
  await rest('liberacoes_pc', 'POST', { personagem_id: pcId, jogador_email: LEITOR, nome: true });

  const pagina = await abrir(browser, LEITOR);
  const abrirPc = async (aba: string) => {
    await irPara(pagina, 'Personagens');
    await pagina.getByRole('tab', { name: aba }).click();
    await pagina.getByRole('button', { name: new RegExp(NOME) }).click();
    await expect(pagina.getByRole('button', { name: /^Voltar/ })).toBeVisible();
    await expect(pagina.getByText('Carregando ficha...')).toHaveCount(0);
  };

  await abrirPc('Jogadores');
  await expect(pagina.getByRole('heading', { name: new RegExp(NOME) })).toBeVisible();
  await expect(pagina.getByText('Meio-elfa')).toHaveCount(0);

  await rest(`liberacoes_pc?personagem_id=eq.${pcId}`, 'PATCH', { atributos: true });
  await pagina.reload();
  await abrirPc('Jogadores');
  await expect(pagina.getByText('Meio-elfa', { exact: true })).toBeVisible();

  // Arquivada: pílula no cabeçalho, e o campo antigo do cabeçalho não repete.
  await rest(`personagens?id=eq.${pcId}&select=id`, 'PATCH', { ativo: false });
  await pagina.reload();
  await abrirPc('Arquivados');
  await expect(pagina.locator('.cabecalho-ficha__raca')).toHaveText('Raça Meio-elfa');
  await expect(pagina.getByText('Elfa', { exact: true })).toHaveCount(0);
  await pagina.context().close();
});

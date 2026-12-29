import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';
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

// Markdown num campo só, com Editar e Visualizar (F16.9): abre para ler quando
// tem texto e para escrever quando está vazio, nunca mostra os dois juntos e
// não perde o que foi digitado. A jogadora e o PC são só deste arquivo.

const MESTRE = 'unipolaris@gmail.com';
const DONA = 'e2e.markdown.dona@exemplo.com';
const SUFIXO = Date.now().toString(36);
const NOME = `E2E Markdown ${SUFIXO}`;
const ITEM = `E2E Markdown item ${SUFIXO}`;
const PASTA = `E2E Markdown pasta ${SUFIXO}`;
const DOC = `E2E Markdown doc ${SUFIXO}`;
const GUIA = `E2E Markdown guia ${SUFIXO}`;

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
  await rest('itens?nome=like.E2E Markdown *', 'DELETE');
  await apagarPersonagens('nome=like.E2E Markdown *', mestre);
  // Documentos antes da pasta: ela não sai com filhos dentro.
  await rest('nos_lore?titulo=like.E2E Markdown *&tipo=eq.documento', 'DELETE');
  await rest('nos_lore?titulo=like.E2E Markdown *', 'DELETE');
  await rest('guias_sessao?titulo=like.E2E Markdown *', 'DELETE');
  await rest(`usuarios_autorizados?email=eq.${DONA}`, 'DELETE');
}

async function abrir(browser: Browser, email: string, viewport = { width: 390, height: 844 }): Promise<Page> {
  const sessao = await sessaoLocal(email);
  const contexto = await browser.newContext({ viewport });
  await contexto.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    chaveSessao(),
    JSON.stringify(sessao),
  ]);
  const pagina = await contexto.newPage();
  await pagina.goto('/');
  return pagina;
}

const botao = (campo: Locator, nome: 'Editar' | 'Visualizar') =>
  campo.getByRole('button', { name: nome, exact: true });

/** O modo do campo, com a garantia de que só um dos dois lados aparece. */
async function esperarModo(campo: Locator, modo: 'Editar' | 'Visualizar') {
  const editando = modo === 'Editar';
  await expect(botao(campo, 'Editar')).toHaveAttribute('aria-pressed', String(editando));
  await expect(botao(campo, 'Visualizar')).toHaveAttribute('aria-pressed', String(!editando));
  await expect(campo.locator('textarea')).toBeVisible({ visible: editando });
  await expect(campo.getByRole('group', { name: /^Visualização: / })).toHaveCount(editando ? 0 : 1);
}

async function conferirTela(pagina: Page) {
  expect(await pagina.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    pagina.viewportSize()!.width,
  );
  const { violations } = await new AxeBuilder({ page: pagina })
    .include('.campo-md')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

test.beforeEach(async () => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  mestre = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar();
  await rest('usuarios_autorizados', 'POST', { email: DONA, papel: 'jogador' });
  await garantirUsuarioTeste(DONA);
  const [pc] = await rest('personagens?select=id', 'POST', { tipo: 'PC', nome: NOME, dono_email: DONA, ativo: true });
  pcId = String(pc.id);
});

test.afterEach(async () => {
  if (mestre) await limpar();
});

test('ficha: maestria, perícia, entrada e anotações abrem no modo certo e guardam o texto', async ({ browser }) => {
  test.setTimeout(120_000);
  await rest('maestrias_personagem', 'POST', {
    personagem_id: pcId, nome: 'Corte', atributo: 'FOR', efeito_md: 'Golpe **rápido**',
  });
  await rest('pericias_personagem', 'POST', { personagem_id: pcId, nome: 'Escalada', efeito_md: '' });
  const [secao] = await rest('secoes', 'POST', { personagem_id: pcId, nome: 'Crônicas', ordem: 1 });
  await rest('entradas', 'POST', { secao_id: secao.id, titulo: 'Queda', descricao_md: 'A *torre* caiu', ordem: 1 });

  const pagina = await abrir(browser, DONA);
  await pagina.getByRole('tab', { name: 'Habilidades' }).click();

  // O formulário abre pelo Editar do card (spec 5.9).
  await pagina.getByRole('button', { name: 'Editar Corte' }).click();
  await pagina.getByRole('button', { name: 'Editar Escalada' }).click();
  const maestria = pagina.locator('.maestria-card .campo-md');
  await esperarModo(maestria, 'Visualizar');
  await expect(maestria.locator('strong')).toHaveText('rápido');
  await esperarModo(pagina.locator('.pericia-card .campo-md'), 'Editar');
  await conferirTela(pagina);

  // Pelo teclado: Enter e Espaço trocam o modo, e o foco fica no botão.
  await botao(maestria, 'Editar').focus();
  await pagina.keyboard.press('Enter');
  await esperarModo(maestria, 'Editar');
  await expect(botao(maestria, 'Editar')).toBeFocused();
  await maestria.getByRole('textbox', { name: 'Efeito' }).fill('Golpe **duplo**');
  await botao(maestria, 'Visualizar').focus();
  await pagina.keyboard.press('Space');
  await esperarModo(maestria, 'Visualizar');
  await expect(maestria.locator('strong')).toHaveText('duplo');
  await botao(maestria, 'Editar').click();
  await expect(maestria.getByRole('textbox', { name: 'Efeito' })).toHaveValue('Golpe **duplo**');

  // Trocar o modo não salva; salvar em Visualizar grava o que foi escrito.
  const gravado = () => rest(`maestrias_personagem?personagem_id=eq.${pcId}&select=efeito_md`, 'GET');
  expect(await gravado()).toEqual([{ efeito_md: 'Golpe **rápido**' }]);
  await botao(maestria, 'Visualizar').click();
  await pagina.getByRole('button', { name: 'Salvar maestria' }).click();
  await expect.poll(gravado).toEqual([{ efeito_md: 'Golpe **duplo**' }]);

  // Anotações: vazias abrem para escrever; com texto, para ler.
  await pagina.getByRole('tab', { name: 'Anotações' }).click();
  // As entradas das seções ficam na mesma sub-aba.
  const entrada = pagina.locator('.entrada-card .campo-md');
  await esperarModo(entrada, 'Visualizar');
  await expect(entrada.locator('em')).toHaveText('torre');
  const anotacoes = pagina.locator('.bloco-texto .campo-md');
  await esperarModo(anotacoes, 'Editar');
  await expect(anotacoes.getByRole('button', { name: 'Inserir imagem' })).toBeVisible();
  await botao(anotacoes, 'Visualizar').click();
  await expect(anotacoes.getByText('Nada escrito ainda.')).toBeVisible();
  await botao(anotacoes, 'Editar').click();
  await anotacoes.locator('textarea').fill('Dívida com o **ferreiro**\nPagar até a lua cheia');
  await botao(anotacoes, 'Visualizar').click();
  await esperarModo(anotacoes, 'Visualizar');
  await expect(anotacoes.getByRole('button', { name: 'Inserir imagem' })).toBeHidden();
  // A quebra de linha simples continua aparecendo nas anotações.
  await expect(anotacoes.locator('.markdown-texto p')).toHaveCSS('white-space-collapse', 'preserve-breaks');
  await conferirTela(pagina);
  await pagina.getByRole('button', { name: 'Salvar anotações' }).click();
  await expect(pagina.getByText('Bloco salvo.')).toBeVisible();
  await pagina.reload();
  await pagina.getByRole('tab', { name: 'Anotações' }).click();
  await esperarModo(anotacoes, 'Visualizar');
  await expect(anotacoes.locator('strong')).toHaveText('ferreiro');
  await pagina.context().close();
});

test('item: a descrição ganha o Visualizar e volta vazia, para escrever, depois de criar', async ({ browser }) => {
  const pagina = await abrir(browser, DONA);
  await irPara(pagina, 'Itens');
  const formulario = pagina.locator('.form-item');
  const descricao = formulario.locator('.campo-md');
  await esperarModo(descricao, 'Editar');
  await formulario.getByLabel('Nome').fill(ITEM);
  await descricao.getByRole('textbox', { name: 'Descrição' }).fill('Lâmina **leve**');
  await botao(descricao, 'Visualizar').click();
  await esperarModo(descricao, 'Visualizar');
  await expect(descricao.locator('strong')).toHaveText('leve');
  await conferirTela(pagina);
  await formulario.getByRole('button', { name: 'Criar item' }).click();
  await expect(pagina.getByText(ITEM)).toBeVisible();
  await esperarModo(descricao, 'Editar');
  await expect(descricao.locator('textarea')).toHaveValue('');
  expect(await rest(`itens?nome=eq.${encodeURIComponent(ITEM)}&select=descricao_md`, 'GET')).toEqual([
    { descricao_md: 'Lâmina **leve**' },
  ]);
  await pagina.context().close();
});

test('Lore e Guia: o mesmo campo, com "/" e "Inserir imagem"', async ({ browser }) => {
  test.setTimeout(120_000);
  const [pasta] = await rest('nos_lore', 'POST', { tipo: 'pasta', titulo: PASTA, ordem: 0 });
  await rest('nos_lore', 'POST', {
    tipo: 'documento', pai_id: pasta.id, titulo: DOC, conteudo_md: '# Queda\n\nA **torre** caiu', ordem: 0,
  });
  const [guia] = await rest('guias_sessao', 'POST', { titulo: GUIA });
  await rest('guia_secoes', 'POST', [
    { guia_id: guia.id, tipo: 'sinopse', conteudo_md: 'O *moinho*', ordem: 0 },
    { guia_id: guia.id, tipo: 'cenas', conteudo_md: '', ordem: 1 },
  ]);

  const pagina = await abrir(browser, MESTRE);
  await irPara(pagina, 'Lore');
  await pagina.locator('.lore-no__titulo', { hasText: DOC }).click();
  const documento = pagina.locator('.lore-documento .campo-md');
  await esperarModo(documento, 'Visualizar');
  await expect(documento.getByRole('heading', { name: 'Queda' })).toBeVisible();
  await conferirTela(pagina);
  await botao(documento, 'Editar').click();
  await expect(documento.getByRole('button', { name: 'Inserir imagem' })).toBeVisible();

  // O "/" continua abrindo a busca, e o link entra onde o cursor estava.
  const escrita = documento.locator('textarea');
  await escrita.press('Control+End');
  await escrita.pressSequentially(` /${DOC}`);
  await pagina.locator('.comando-link__item', { hasText: DOC }).click();
  await expect(escrita).toHaveValue(/^# Queda\n\nA \*\*torre\*\* caiu \[E2E Markdown doc .+\]\(lore:[0-9a-f-]+\) $/);
  await botao(documento, 'Visualizar').click();
  await expect(documento.locator('.link-interno--lore')).toContainText(DOC);

  await irPara(pagina, 'Guia');
  await pagina.getByText(GUIA, { exact: true }).first().click();
  const secaoDe = (nome: string) =>
    pagina.locator('.guia-detalhe .guia-secao', { has: pagina.getByRole('heading', { name: nome }) }).locator('.campo-md');
  await esperarModo(secaoDe('Sinopse'), 'Visualizar');
  await esperarModo(secaoDe('Cenas'), 'Editar');
  await expect(pagina.getByRole('group', { name: 'Modo: Sinopse' })).toBeVisible();
  await conferirTela(pagina);
  await pagina.context().close();
});

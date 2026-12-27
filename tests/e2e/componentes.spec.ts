import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// UI.3 — componentes de seção (src/ui): navegação por teclado, atributos aria e
// prefers-reduced-motion. Roda na página de amostra, que existe no build do E2E
// (`--mode e2e`, ver main.tsx) e não usa login nem dados.

async function abrirAmostra(page: Page) {
  await page.goto('/amostra');
  await expect(page.getByRole('heading', { name: 'Componentes', exact: true })).toBeVisible();
}

test('abas: setas, Home e End trocam de aba, pulam a desabilitada e mantêm um só foco', async ({
  page,
}) => {
  await abrirAmostra(page);
  const grupo = page.locator('[data-amostra="abas"]');
  const aba = (nome: string) => grupo.getByRole('tab', { name: nome });

  await expect(grupo.getByRole('tablist')).toHaveAttribute('aria-orientation', 'horizontal');
  await expect(aba('Sol')).toHaveAttribute('aria-selected', 'true');
  await expect(aba('Sol')).toHaveAttribute('tabindex', '0');
  await expect(aba('Lua')).toHaveAttribute('tabindex', '-1');
  await expect(aba('Eclipse')).toBeDisabled();

  // Painel ligado à aba ativa por aria-controls e aria-labelledby.
  const painel = grupo.getByRole('tabpanel');
  await expect(painel).toHaveAttribute('aria-labelledby', 'aba-amostra-sol');
  await expect(aba('Sol')).toHaveAttribute('aria-controls', 'painel-amostra-sol');
  await expect(painel).toHaveAttribute('id', 'painel-amostra-sol');

  await aba('Sol').focus();
  await page.keyboard.press('ArrowRight');
  await expect(aba('Lua')).toBeFocused();
  await expect(aba('Lua')).toHaveAttribute('aria-selected', 'true');
  await expect(painel).toHaveText('Conteúdo da aba Lua.');

  // Eclipse está desabilitada: a seta pula para Estrelas.
  await page.keyboard.press('ArrowRight');
  await expect(aba('Estrelas')).toBeFocused();
  await expect(aba('Eclipse')).toHaveAttribute('aria-selected', 'false');

  // Volta ao começo pela ponta (circular), Home e End.
  await page.keyboard.press('ArrowRight');
  await expect(aba('Sol')).toBeFocused();
  await page.keyboard.press('End');
  await expect(aba('Estrelas')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(aba('Sol')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(aba('Estrelas')).toBeFocused();

  // Só a aba ativa entra na ordem do Tab.
  await expect(grupo.locator('[role="tab"][tabindex="0"]')).toHaveCount(1);
});

test('abas simples (sub-abas da Ficha): setas trocam de aba e movem o foco', async ({ page }) => {
  await abrirAmostra(page);
  const grupo = page.locator('[data-amostra="abas-simples"]');
  const aba = (nome: string) => grupo.getByRole('tab', { name: nome });

  await aba('Primeira').focus();
  await page.keyboard.press('ArrowRight');
  await expect(aba('Segunda')).toBeFocused();
  await expect(aba('Segunda')).toHaveAttribute('aria-selected', 'true');
  await expect(aba('Segunda')).toHaveAttribute('aria-controls', 'painel-simples-b');
  await expect(grupo.getByRole('tabpanel')).toHaveText('Painel da segunda.');
  await page.keyboard.press('End');
  await expect(aba('Terceira')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(aba('Primeira')).toBeFocused();
  await expect(grupo.locator('[role="tab"][tabindex="0"]')).toHaveCount(1);
});

test('diálogo de confirmação: foco preso e devolvido, Esc fecha e o erro fica nele', async ({ page }) => {
  await abrirAmostra(page);
  const gatilho = page.getByRole('button', { name: 'Abrir confirmação' });
  const dialogo = page.getByRole('dialog', { name: 'Apagar Espada do Alvorecer?' });
  const cancelar = dialogo.getByRole('button', { name: 'Cancelar' });
  const apagar = dialogo.getByRole('button', { name: 'Apagar' });

  await gatilho.focus();
  await page.keyboard.press('Enter');
  await expect(dialogo).toBeVisible();
  // O foco começa no botão que não faz nada.
  await expect(cancelar).toBeFocused();
  // Tab nunca chega à página de trás.
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    expect(
      await page.evaluate(() => {
        const foco = document.activeElement;
        return foco === document.body || foco?.closest('dialog') !== null;
      }),
    ).toBe(true);
  }

  await page.keyboard.press('Escape');
  await expect(dialogo).toHaveCount(0);
  await expect(gatilho).toBeFocused();

  // Falha: a mensagem aparece e o diálogo continua aberto para tentar de novo.
  await gatilho.click();
  await apagar.click();
  await expect(dialogo.getByRole('alert')).toHaveText('Sem conexão.');
  await apagar.click();
  await expect(dialogo).toHaveCount(0);
  await expect(gatilho).toBeFocused();
});

test('seletor de personagem: digitar, setas, Enter e Esc, com a lista por cima do resto', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirAmostra(page);
  const amostra = page.locator('[data-amostra="seletor"]');
  const campo = amostra.getByRole('combobox', { name: 'Ligar a' });
  const opcoes = amostra.getByRole('option');
  const escolhido = amostra.getByText(/^Escolhido:/);

  // O foco sozinho não abre; a seta abre e marca a primeira.
  await campo.focus();
  await expect(campo).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowDown');
  await expect(campo).toHaveAttribute('aria-expanded', 'true');
  await expect(opcoes).toHaveCount(5);
  await expect(opcoes.first()).toHaveAttribute('aria-selected', 'true');
  await expect(campo).toHaveAttribute('aria-activedescendant', (await opcoes.first().getAttribute('id'))!);
  await expect(campo).toHaveAttribute('aria-controls', (await amostra.getByRole('listbox').getAttribute('id'))!);
  await expect(amostra.getByRole('status')).toHaveText('5 na lista. Mais 2: continue digitando.');
  const axe = await new AxeBuilder({ page }).include('[data-amostra="seletor"]').analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);

  // Digitar reduz a lista, sem empurrar o botão de baixo.
  await page.keyboard.press('Escape');
  await expect(opcoes).toHaveCount(0);
  const botao = amostra.getByRole('button', { name: 'Limpar escolha' });
  const antes = await botao.boundingBox();
  await page.keyboard.type('irma');
  await expect(opcoes).toHaveText(['Irmã Calla NPC · ligado a Lyra']);
  expect(await botao.boundingBox()).toEqual(antes);

  // Com um resultado só, o Enter escolhe.
  await page.keyboard.press('Enter');
  await expect(campo).toHaveValue('Irmã Calla');
  await expect(escolhido).toHaveText('Escolhido: calla');
  await expect(opcoes).toHaveCount(0);
  await expect(campo).toBeFocused();

  // Tocar de novo mostra todos; mudar o texto desfaz a escolha.
  await campo.click();
  await expect(opcoes).toHaveCount(5);
  await page.keyboard.type('zzz');
  await expect(escolhido).toHaveText('Escolhido: ninguém');
  await expect(amostra.getByRole('status')).toHaveText('Nenhum personagem encontrado.');

  // Setas e Enter; depois o toque.
  await campo.fill('ca');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(escolhido).toHaveText('Escolhido: calla');
  await campo.fill('cad');
  await opcoes.filter({ hasText: 'Cadmo' }).click();
  await expect(escolhido).toHaveText('Escolhido: cadmo');
  await expect(campo).toHaveValue('Cadmo');

  // Quem usa a peça pode limpar, e sair do campo fecha a lista.
  await botao.click();
  await expect(campo).toHaveValue('');
  await campo.click();
  await expect(opcoes).toHaveCount(5);
  await page.keyboard.press('Tab');
  await expect(opcoes).toHaveCount(0);
});

test('lista com busca: contagem, texto extra e filtros em pílulas', async ({ page }) => {
  await abrirAmostra(page);
  const lista = page.locator('[data-amostra="lista"]');
  const itens = lista.getByRole('listitem');
  const contagem = lista.locator('.lista-paginada__contagem');
  await expect(contagem).toHaveText('7 personagens');
  await lista.getByLabel('Buscar por nome').fill('lyra');
  await expect(contagem).toHaveText('2 de 7');
  await lista.getByRole('button', { name: 'NPCs', exact: true }).click();
  await expect(lista.getByRole('button', { name: 'NPCs', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(itens).toHaveText(['Irmã Calla']);
  await expect(contagem).toHaveText('1 de 7');
});

test('seção expansível: Enter e Espaço recolhem e expandem, com aria-expanded', async ({ page }) => {
  await abrirAmostra(page);
  const secao = page.locator('section.secao', { has: page.getByRole('heading', { name: 'Anotações do mestre' }) });
  const titulo = secao.getByRole('button', { name: 'Anotações do mestre' });
  const conteudo = secao.locator('.secao__conteudo');

  await expect(titulo).toHaveAttribute('aria-expanded', 'true');
  const idConteudo = await conteudo.getAttribute('id');
  await expect(titulo).toHaveAttribute('aria-controls', idConteudo!);
  await expect(secao).toHaveAttribute('aria-labelledby', /titulo/);

  await titulo.focus();
  await page.keyboard.press('Enter');
  await expect(titulo).toHaveAttribute('aria-expanded', 'false');
  await expect(conteudo).toBeHidden();
  await expect(secao.getByRole('button', { name: 'Expandir seção' })).toHaveAttribute('aria-expanded', 'false');

  await page.keyboard.press('Space');
  await expect(titulo).toHaveAttribute('aria-expanded', 'true');
  await expect(conteudo).toBeVisible();
  await expect(conteudo).toHaveAttribute('role', 'region');
});

test('gaveta: abre como diálogo, prende o Tab, fecha com Esc e devolve o foco', async ({ page }) => {
  await abrirAmostra(page);
  const gatilho = page.getByRole('button', { name: 'Abrir gaveta' });
  await gatilho.focus();
  await page.keyboard.press('Enter');

  const dialogo = page.getByRole('dialog', { name: 'Editar recurso' });
  await expect(dialogo).toBeVisible();
  await expect(dialogo).toHaveAttribute('aria-modal', 'true');
  await expect(dialogo).toBeFocused();

  // O Tab circula dentro da gaveta: fechar → campo → salvar → fechar.
  const fechar = dialogo.getByRole('button', { name: 'Fechar gaveta' });
  const salvar = dialogo.getByRole('button', { name: 'Salvar' });
  await fechar.focus();
  await page.keyboard.press('Tab');
  await expect(dialogo.getByRole('textbox', { name: 'Valor' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(salvar).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(fechar).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(salvar).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(dialogo).toHaveCount(0);
  await expect(gatilho).toBeFocused();
});

test('estados: vazio e carregando anunciam como status; erro como alerta', async ({ page }) => {
  await abrirAmostra(page);
  const estados = page.locator('[data-amostra="estados"]');
  await expect(estados.getByRole('status').filter({ hasText: 'Sem maestrias' })).toHaveAttribute('aria-live', 'polite');
  await expect(estados.getByRole('status').filter({ hasText: 'Carregando a ficha' })).toBeVisible();
  await expect(estados.getByRole('alert').filter({ hasText: 'Falhou' })).toBeVisible();
  // Ícones dos estados são decorativos.
  await expect(estados.locator('svg:not([aria-hidden="true"])')).toHaveCount(0);
});

test('reduced-motion: abas, seção, gaveta e carregando ficam sem transição e sem animação', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrirAmostra(page);

  const transicao = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--transicao').trim(),
  );
  expect(transicao).toBe('0ms');

  const duracoes = async (seletor: string) =>
    page.locator(seletor).first().evaluate((el) => {
      const estilo = getComputedStyle(el);
      return {
        transicao: estilo.transitionDuration.split(',').map((d) => parseFloat(d)),
        animacao: estilo.animationName,
      };
    });

  for (const seletor of ['.abas__botao', '.abas__indicador', '.secao__botao-recolher', '.estado__spinner']) {
    const { transicao: t, animacao } = await duracoes(seletor);
    expect(Math.max(...t), `${seletor}: transição`).toBe(0);
    expect(animacao, `${seletor}: animação`).toBe('none');
  }

  await page.getByRole('button', { name: 'Abrir gaveta' }).click();
  const gaveta = await duracoes('.gaveta__container');
  expect(Math.max(...gaveta.transicao), 'gaveta: transição').toBe(0);
});

test('sem reduced-motion: as transições continuam ligadas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await abrirAmostra(page);
  const duracao = await page
    .locator('.abas__botao')
    .first()
    .evaluate((el) => Math.max(...getComputedStyle(el).transitionDuration.split(',').map((d) => parseFloat(d))));
  expect(duracao).toBeGreaterThan(0);
});

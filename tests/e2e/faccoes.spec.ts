import { expect, test, type Browser, type Page } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  envLocal,
  garantirPcAtivo,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { irPara } from './navegacao';

// F20.1: o mestre cria a facção e liga documentos e personagens; o jogador só descobre a
// facção pelo que já está liberado para ele. As permissões estão em testes_faccoes.sql.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');

// Sem isto, um botão que não aparece só falha no fim do teste, sem dizer qual.
test.use({ actionTimeout: 10_000 });
test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

async function abrirFaccoes(browser: Browser, email: string, width: number): Promise<Page> {
  const contexto = await browser.newContext({ viewport: { width, height: 844 }, baseURL: 'http://localhost:4173' });
  await contexto.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(await sessaoLocal(email))],
  );
  const page = await contexto.newPage();
  await page.goto('/');
  await abrirAba(page);
  return page;
}

async function abrirAba(page: Page) {
  // O menu só existe depois que o app abre.
  await expect(
    page.getByLabel('Sistema', { exact: true }).or(page.getByRole('button', { name: 'Mais opções' })).first(),
  ).toBeVisible();
  await irPara(page, 'Facções');
  await expect(page.getByRole('heading', { name: 'Facções', exact: true })).toBeVisible();
}

const semSobra = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('o mestre monta a facção, e o jogador descobre só o que foi liberado', async ({ browser }) => {
  test.setTimeout(90_000);
  const headers = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  const rest = async (caminho: string, method: string, corpo?: unknown) => {
    const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
      method,
      headers: { ...headers, Prefer: 'return=representation' },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    const texto = await resposta.text();
    if (!resposta.ok) throw new Error(`${caminho}: ${texto}`);
    return JSON.parse(texto) as { id: string }[];
  };

  const s = Date.now().toString(36);
  const conselho = `E2E Conselho ${s}`;
  const nomes = { doc: `E2E Pacto ${s}`, segredo: `E2E Traição ${s}`, npc: `E2E Aster ${s}` };
  const pcId = await garantirPcAtivo(JOGADOR!, 'E2E PC Facções');
  const [pasta] = await rest('nos_lore', 'POST', { tipo: 'pasta', titulo: `E2E Reinos ${s}` });
  const [doc] = await rest('nos_lore', 'POST', {
    tipo: 'documento', titulo: nomes.doc, pai_id: pasta.id, conteudo_md: 'Sete cadeiras, sete votos.',
  });
  const [segredo] = await rest('nos_lore', 'POST', { tipo: 'documento', titulo: nomes.segredo, pai_id: pasta.id });
  const [npc] = await rest('personagens?select=id', 'POST', { tipo: 'NPC', nome: nomes.npc, liberado_ao_jogador: true });

  try {
    const mestre = await abrirFaccoes(browser, MESTRE, 1280);
    await mestre.getByRole('button', { name: 'Nova facção' }).click();
    const form = mestre.getByRole('dialog', { name: 'Nova facção' });
    await form.getByRole('button', { name: 'Salvar' }).click();
    await expect(form.getByText('Escreva o nome da facção.')).toBeVisible();
    await form.getByLabel('Nome').fill(conselho);
    await form.getByLabel('Cor da facção').fill('#101010');
    await expect(form.getByText(/^Esta cor é escura demais/)).toBeVisible();
    await form.getByRole('button', { name: 'Dourado' }).click();
    await form.getByLabel(/^Descrição/).fill('Os sete que decidem.');
    // Escolher o ícone fecha o diálogo por um momento: nada do que foi digitado se perde.
    await form.getByRole('button', { name: 'Escolher ícone' }).click();
    await mestre.getByRole('button', { name: 'Fechar', exact: true }).click();
    await expect(form.getByLabel('Nome')).toHaveValue(conselho);
    await form.getByRole('button', { name: 'Salvar' }).click();
    await expect(mestre.getByRole('heading', { name: conselho })).toBeVisible();
    await expect(mestre.getByText('Nada nesta facção ainda.')).toBeVisible();

    const adicionar = mestre.getByRole('combobox', { name: 'Adicionar documento ou personagem' });
    for (const nome of Object.values(nomes)) {
      await adicionar.fill(nome);
      await mestre.getByRole('option', { name: nome }).click();
      await expect(mestre.getByRole('button', { name: `Tirar ${nome} de ${conselho}` })).toBeVisible();
    }
    await expect(mestre.getByText('2 assuntos · 1 personagem')).toBeVisible();

    // O NPC liberado fica em segredo: nada mais dela é visível ao jogador.
    const doNpc = mestre.getByRole('listitem').filter({ hasText: nomes.npc });
    const chave = doNpc.getByRole('switch', { name: 'Ligação secreta' });
    const gravou = () =>
      mestre.waitForResponse((r) => r.url().includes('/faccao_ligacoes') && r.request().method() === 'PATCH' && r.ok());
    await Promise.all([gravou(), doNpc.locator('.chave').click()]);
    await expect(chave).toBeChecked();
    await mestre.getByRole('button', { name: 'Voltar para Facções' }).click();
    const linhaMestre = mestre.getByRole('button', { name: new RegExp(conselho) });
    await expect(linhaMestre).toContainText('Nenhum jogador vê ainda');

    const jogador = await abrirFaccoes(browser, JOGADOR!, 390);
    const recarregar = async () => {
      await jogador.reload();
      const chegou = jogador.waitForResponse((r) => r.url().includes('/faccao_ligacoes') && r.ok());
      await abrirAba(jogador);
      await chegou;
      await expect(jogador.getByText('Carregando facções...')).toHaveCount(0);
    };
    await recarregar();
    const linhaJogador = jogador.getByRole('button', { name: new RegExp(conselho) });
    await expect(linhaJogador).toHaveCount(0);

    await rest('liberacoes_lore', 'POST', { no_id: doc.id, personagem_id: pcId, modo: 'so_no' });
    await recarregar();
    await expect(linhaJogador).toContainText('1 assunto · 0 personagens');
    await linhaJogador.click();
    await expect(jogador.getByText('Os sete que decidem.')).toBeVisible();
    await expect(jogador.getByText(nomes.segredo)).toHaveCount(0);
    await expect(jogador.getByText(nomes.npc)).toHaveCount(0);
    await expect(jogador.getByRole('switch')).toHaveCount(0);
    expect(await semSobra(jogador)).toBeLessThanOrEqual(0);
    await jogador.getByRole('button', { name: new RegExp(nomes.doc) }).click();
    await expect(jogador.getByText('Sete cadeiras, sete votos.')).toBeVisible();
    await jogador.getByRole('button', { name: `Voltar para ${conselho}` }).click();
    await expect(jogador.getByRole('heading', { name: conselho })).toBeVisible();

    // Sem o segredo, o NPC entra na lista do jogador e abre a ficha.
    await linhaMestre.click();
    await Promise.all([gravou(), doNpc.locator('.chave').click()]);
    await expect(chave).not.toBeChecked();
    await recarregar();
    await linhaJogador.click();
    await jogador.getByRole('button', { name: 'Personagens', exact: true }).click();
    await expect(jogador.getByText('1 de 2')).toBeVisible();
    await jogador.getByRole('button', { name: new RegExp(nomes.npc) }).click();
    await expect(jogador.getByRole('heading', { name: nomes.npc })).toBeVisible();

    // Na ficha, o mestre vê e tira a ligação.
    await doNpc.locator('.ficha-item').click();
    const bloco = mestre.getByRole('region', { name: 'Facções' });
    await bloco.getByRole('button', { name: `Tirar de ${conselho}` }).click();
    await expect(bloco.getByText('Em nenhuma facção.')).toBeVisible();
    await bloco.getByRole('button', { name: 'Adicionar facção' }).click();
    await bloco.getByRole('combobox', { name: 'Facção' }).selectOption({ label: conselho });
    await bloco.locator('.chave').click();
    await bloco.getByRole('button', { name: 'Adicionar', exact: true }).click();
    await expect(bloco.getByText(`${conselho} · secreta`)).toBeVisible();
    await mestre.getByRole('button', { name: `Voltar para ${conselho}` }).click();
    await expect(chave).toBeChecked();

    // E na Lore, pelo documento.
    await irPara(mestre, 'Lore');
    await mestre.getByLabel('Buscar na lore').fill(nomes.segredo);
    await mestre.locator('.lore-busca__titulo').click();
    await expect(mestre.getByRole('region', { name: 'Facções' }).getByText(conselho)).toBeVisible();

    await irPara(mestre, 'Facções');
    await linhaMestre.click();
    await mestre.getByRole('button', { name: 'Apagar', exact: true }).click();
    await mestre.getByRole('dialog').getByRole('button', { name: 'Apagar' }).click();
    await expect(mestre.getByRole('button', { name: 'Nova facção' })).toBeVisible();
    await expect(linhaMestre).toHaveCount(0);
    expect(await rest(`nos_lore?id=in.(${doc.id},${segredo.id})&select=id`, 'GET')).toHaveLength(2);
  } finally {
    for (const caminho of [
      `faccoes?nome=eq.${encodeURIComponent(conselho)}`,
      `nos_lore?id=in.(${doc.id},${segredo.id})`,
      `nos_lore?id=eq.${pasta.id}`,
      `personagens?id=eq.${npc.id}`,
    ]) {
      await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, { method: 'DELETE', headers });
    }
  }
});

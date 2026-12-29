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

// Efeitos de equipamento (F15.2): o mestre cria um equipamento no armazém,
// adiciona efeitos (+300 CON e +10% de HP) e entrega ao PC do jogador. Na
// ficha, o atributo e o passivo mostram o equipamento como origem; ao
// desativar o item, os efeitos saem do cálculo. O jogador também edita os
// efeitos do próprio equipamento (dono, 20/12/2026).

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');

async function entrar(contexto: import('@playwright/test').BrowserContext, email: string) {
  const sessao = await sessaoLocal(email);
  await contexto.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(sessao)],
  );
}

test('efeitos de equipamento: mestre edita, ficha do jogador calcula e mostra a origem', async ({ browser }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');
  test.setTimeout(120_000);

  const tokenMestre = String((await sessaoLocal(MESTRE)).access_token);
  const nome = `E2E Anel F15 ${Date.now()}`;

  try {
    const busca = await fetch(
      `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(JOGADOR!)}&tipo=eq.PC&ativo=eq.true&select=id,nome`,
      { headers: headersRest(tokenMestre) },
    );
    const pc = ((await busca.json()) as { id: string; nome: string }[])[0];
    test.skip(!pc, 'Jogador sem PC ativo.');

    // Mestre: cria o equipamento no armazém e edita os efeitos.
    const contextoMestre = await browser.newContext();
    await entrar(contextoMestre, MESTRE);
    const mestre = await contextoMestre.newPage();
    await mestre.goto('/');
    await irPara(mestre, 'Armazém');
    const form = mestre.locator('.form-item');
    await form.locator('input').first().fill(nome);
    await form.locator('select').first().selectOption('equipamento');
    await form.getByLabel('Atributo do dano').selectOption('DES');
    await form.getByRole('button', { name: 'Criar no armazém' }).click();

    const item = mestre.locator('.aba-itens__item', { hasText: nome });
    const efeitos = item.getByRole('group', { name: `Efeitos de ${nome}` });
    await expect(efeitos).toContainText('Dano com DES');
    await efeitos.getByRole('button', { name: 'Editar efeitos' }).click();

    await efeitos.getByLabel('Alvo').selectOption('CON');
    await efeitos.getByLabel('Tipo').selectOption('fixo');
    await efeitos.getByLabel('Valor').fill('300');
    await efeitos.getByRole('button', { name: 'Adicionar efeito' }).click();
    await expect(efeitos.getByText('+300 CON')).toBeVisible();

    await efeitos.getByLabel('Alvo').selectOption('hp');
    await efeitos.getByLabel('Tipo').selectOption('percentual');
    await efeitos.getByLabel('Valor').fill('10');
    await efeitos.getByRole('button', { name: 'Adicionar efeito' }).click();
    await expect(efeitos.getByText('+10% de HP máximo')).toBeVisible();

    // Um terceiro efeito, removido em seguida.
    await efeitos.getByLabel('Alvo').selectOption('carga');
    await efeitos.getByLabel('Tipo').selectOption('fixo');
    await efeitos.getByLabel('Valor').fill('5');
    await efeitos.getByRole('button', { name: 'Adicionar efeito' }).click();
    // Remover pede confirmação (F17.5): cancelar mantém o efeito.
    const confirmacao = mestre.getByRole('dialog', { name: 'Remover +5 kg Carga?' });
    await efeitos.getByRole('button', { name: 'Remover +5 kg Carga' }).click();
    await confirmacao.getByRole('button', { name: 'Cancelar' }).click();
    await expect(confirmacao).toHaveCount(0);
    await expect(efeitos.getByText('+5 kg Carga')).toBeVisible();
    await efeitos.getByRole('button', { name: 'Remover +5 kg Carga' }).click();
    await confirmacao.getByRole('button', { name: 'Remover' }).click();
    await expect(efeitos.getByText('+5 kg Carga')).toHaveCount(0);

    await item.getByRole('button', { name: 'Entregar' }).click();
    await escolherPersonagem(item.getByLabel(/Destino para entrega/), pc.nome);
    await item.getByRole('button', { name: 'Confirmar entrega' }).click();
    await expect(mestre.locator('.aba-itens__item', { hasText: nome })).toHaveCount(0);
    await contextoMestre.close();

    // Jogador: a ficha mostra o equipamento como origem.
    const contextoJogador = await browser.newContext();
    await entrar(contextoJogador, JOGADOR!);
    const jogador = await contextoJogador.newPage();
    await jogador.goto('/');
    await expect(jogador.locator('.cabecalho-ficha__nome')).toBeVisible({ timeout: 20_000 });
    await jogador.getByRole('button', { name: /Expandir tudo/ }).click();

    const passivos = jogador.getByRole('list', { name: 'Passivos' });
    const hp = passivos.locator('.passivo-cartao--hp');
    await expect(hp).toContainText('de bônus');
    await expect(hp).toContainText(`(10%) de ${nome}`);
    const con = jogador
      .locator('.atributo-card')
      .filter({ has: jogador.locator('.atributo-card__codigo', { hasText: /^CON$/ }) });
    await expect(con).toContainText(`+300 de ${nome}`);

    // Na aba Itens, o jogador lê e edita os efeitos do próprio equipamento.
    await irPara(jogador, 'Itens');
    const itemJogador = jogador.locator('.aba-itens__item', { hasText: nome });
    await expect(itemJogador.getByText('+300 CON')).toBeVisible();
    const efeitosJogador = itemJogador.getByRole('group', { name: `Efeitos de ${nome}` });
    await efeitosJogador.getByRole('button', { name: 'Editar efeitos' }).click();
    await efeitosJogador.getByLabel('Alvo').selectOption('carga');
    await efeitosJogador.getByLabel('Tipo').selectOption('fixo');
    await efeitosJogador.getByLabel('Valor').fill('7');
    await efeitosJogador.getByRole('button', { name: 'Adicionar efeito' }).click();
    await expect(efeitosJogador.getByText('+7 kg Carga')).toBeVisible();
    await efeitosJogador.getByRole('button', { name: 'Remover +7 kg Carga' }).click();
    await jogador
      .getByRole('dialog', { name: 'Remover +7 kg Carga?' })
      .getByRole('button', { name: 'Remover' })
      .click();
    await expect(efeitosJogador.getByText('+7 kg Carga')).toHaveCount(0);
    await efeitosJogador.getByRole('button', { name: 'Fechar efeitos' }).click();

    // Desativar o equipamento tira os efeitos do cálculo.
    await itemJogador.getByRole('button', { name: 'Desativar' }).click();
    await irPara(jogador, 'Ficha');
    await jogador.getByRole('button', { name: /Expandir tudo/ }).click().catch(() => {});
    await expect(jogador.getByRole('list', { name: 'Passivos' }).locator('.passivo-cartao--hp')).not.toContainText(nome);
    await expect(con).not.toContainText(nome);
    await contextoJogador.close();
  } finally {
    // Apagar o item apaga os efeitos (on delete cascade).
    await fetch(`${SUPABASE_URL}/rest/v1/itens?nome=eq.${encodeURIComponent(nome)}`, {
      method: 'DELETE',
      headers: headersRest(tokenMestre),
    });
  }
});

// F15.4: o editor lê o texto do bônus e sugere efeitos; o mestre confirma um
// a um, e o que não foi lido fica listado. O texto do bônus não muda.
test('efeitos de equipamento: sugestões lidas do texto do bônus', async ({ browser }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  test.setTimeout(90_000);

  const tokenMestre = String((await sessaoLocal(MESTRE)).access_token);
  const nome = `E2E Elmo F15 ${Date.now()}`;

  try {
    const contexto = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await entrar(contexto, MESTRE);
    const mestre = await contexto.newPage();
    await mestre.goto('/');
    await expect(mestre.getByRole('button', { name: 'Mais opções' })).toBeVisible({ timeout: 20_000 });
    await irPara(mestre, 'Armazém');
    const form = mestre.locator('.form-item');
    await form.locator('input').first().fill(nome);
    await form.locator('select').first().selectOption('equipamento');
    await form.getByLabel('Bônus').fill('+50 FOR, +2% redução física, +25%');
    await form.getByRole('button', { name: 'Criar no armazém' }).click();

    const item = mestre.locator('.aba-itens__item', { hasText: nome });
    const efeitos = item.getByRole('group', { name: `Efeitos de ${nome}` });
    await efeitos.getByRole('button', { name: 'Editar efeitos' }).click();
    await expect(efeitos).toContainText('Não lido');
    await expect(efeitos.locator('.efeitos-equipamento__nao-lido')).toContainText('+25%');

    await efeitos.getByRole('button', { name: 'Adicionar +50 FOR' }).click();
    await expect(efeitos.locator('.efeitos-equipamento__lista')).toContainText('+50 FOR');
    // A sugestão aceita sai da lista; a outra continua.
    await expect(efeitos.getByRole('button', { name: 'Adicionar +50 FOR' })).toHaveCount(0);
    await efeitos.getByRole('button', { name: /^Adicionar \+2% Redução física/ }).click();
    await expect(efeitos).toContainText('Tudo o que foi lido já está nos efeitos.');

    // O texto do bônus continua igual.
    await expect(item).toContainText('Bônus: +50 FOR, +2% redução física, +25%');
    expect(await mestre.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await contexto.close();
  } finally {
    await fetch(`${SUPABASE_URL}/rest/v1/itens?nome=eq.${encodeURIComponent(nome)}`, {
      method: 'DELETE',
      headers: headersRest(tokenMestre),
    });
  }
});

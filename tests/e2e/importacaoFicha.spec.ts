import { expect, test } from '@playwright/test';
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

// Importação de ficha por JSON, sempre ficha nova. O mestre importa PC ou
// NPC; o jogador sem PC ativo importa só o próprio PC. As fichas de teste são
// apagadas via REST com o token do mestre (itens antes da ficha).

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR_NOVO = 'imp.e2e.jogador@exemplo.com';

async function apagarNpc(token: string, nome: string) {
  const resposta = await fetch(
    `${SUPABASE_URL}/rest/v1/personagens?nome=eq.${encodeURIComponent(nome)}&select=id`,
    { headers: headersRest(token) },
  );
  const linhas = (await resposta.json()) as { id: string }[];
  for (const { id } of linhas) {
    await fetch(`${SUPABASE_URL}/rest/v1/itens?personagem_id=eq.${id}`, { method: 'DELETE', headers: headersRest(token) });
    await apagarPersonagens(`id=eq.${id}`, headersRest(token));
  }
}

test('importação: o mestre cola o JSON, confere e importa um NPC', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  const sessao = await sessaoLocal(MESTRE);
  const token = String(sessao.access_token);
  const nome = `E2E Importado ${Date.now().toString(36)}`;
  await page.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    chaveSessao(),
    JSON.stringify(sessao),
  ]);

  const json = {
    formato: 'unipolaris-ficha',
    versao: 1,
    tipo: 'NPC',
    nome,
    sistema: { classe_tipo: 'magico', faccao: 'lunar', raca: 'Povo do Mar', nivel: 7 },
    atributos: { INT: { valor: 210, dado: 'D8', principal: true } },
    maestrias: [{ nome: 'Olhar Prismático', atributo: 'INT', raridade: 'rara' }],
    cabecalho: [{ chave: 'Idade', valor: '54' }],
    secoes: [{ nome: 'Selos', entradas: [{ titulo: 'Selo da Maré' }] }],
    itens: [{ nome: 'Arpão', categoria: 'equipamento', dado_arma: 'D8' }],
  };

  try {
    await page.goto('/');
    await irPara(page, 'Fichas');
    await page.getByRole('tab', { name: 'NPCs' }).click();
    await page.getByRole('button', { name: 'Importar JSON' }).click();

    const gaveta = page.getByRole('dialog', { name: 'Importar ficha por JSON' });
    await expect(gaveta).toBeVisible();
    await expect(gaveta.getByRole('link', { name: 'playbook de importação' })).toHaveAttribute(
      'href',
      '/playbook-importacao-ficha.md',
    );

    // JSON com erro: lista os problemas e não mostra o botão de importar.
    const campo = gaveta.getByLabel('JSON da ficha');
    await campo.fill(JSON.stringify({ ...json, atributos: { SOR: { valor: 1 } } }));
    await gaveta.getByRole('button', { name: 'Conferir' }).click();
    await expect(gaveta.getByRole('alert')).toContainText('Atributo desconhecido: "SOR"');
    await expect(gaveta.getByRole('button', { name: 'Importar ficha' })).toHaveCount(0);

    // JSON certo, colado com a cerca de código que a IA usa.
    await campo.fill('```json\n' + JSON.stringify(json, null, 2) + '\n```');
    await gaveta.getByRole('button', { name: 'Conferir' }).click();
    const resumo = gaveta.getByRole('region', { name: 'Resumo da importação' });
    await expect(resumo).toContainText(nome);
    await expect(resumo).toContainText('NPC');
    await resumo.getByRole('button', { name: 'Importar ficha' }).click();

    await expect(gaveta).toBeHidden();
    await expect(page.locator('.aba-fichas__aviso')).toHaveText(`NPC "${nome}" importado.`);
    await page.getByRole('button', { name: new RegExp(nome) }).click();
    await expect(page.locator('.cabecalho-ficha__nome')).toHaveText(nome);
    await expect(page.locator('.cabecalho-ficha__raca')).toHaveText('Raça Povo do Mar');

    // No banco: ficha completa, criada como NPC oculto.
    const resposta = await fetch(
      `${SUPABASE_URL}/rest/v1/personagens?nome=eq.${encodeURIComponent(nome)}&select=tipo,liberado_ao_jogador,ficha_sistema(nivel,faccao,raca),itens(nome,categoria),maestrias_personagem(nome)`,
      { headers: headersRest(token) },
    );
    expect(await resposta.json()).toEqual([
      {
        tipo: 'NPC',
        liberado_ao_jogador: false,
        ficha_sistema: { nivel: 7, faccao: 'lunar', raca: 'Povo do Mar' },
        itens: [{ nome: 'Arpão', categoria: 'equipamento' }],
        maestrias_personagem: [{ nome: 'Olhar Prismático' }],
      },
    ]);
  } finally {
    await apagarNpc(token, nome);
  }
});

test('importação: o jogador sem PC importa o próprio PC, e só PC', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  const tokenMestre = String((await sessaoLocal(MESTRE)).access_token);
  const headers = headersRest(tokenMestre);
  const limpar = async () => {
    const resposta = await fetch(
      `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(JOGADOR_NOVO)}&select=nome`,
      { headers },
    );
    for (const { nome } of (await resposta.json()) as { nome: string }[]) await apagarNpc(tokenMestre, nome);
    await fetch(`${SUPABASE_URL}/rest/v1/usuarios_autorizados?email=eq.${encodeURIComponent(JOGADOR_NOVO)}`, {
      method: 'DELETE',
      headers,
    });
  };
  await limpar();
  await fetch(`${SUPABASE_URL}/rest/v1/usuarios_autorizados`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: JOGADOR_NOVO, papel: 'jogador' }),
  });
  await garantirUsuarioTeste(JOGADOR_NOVO);
  const sessao = await sessaoLocal(JOGADOR_NOVO);
  await page.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    chaveSessao(),
    JSON.stringify(sessao),
  ]);
  const nome = `E2E Meu PC ${Date.now().toString(36)}`;

  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Importar ficha pronta (JSON)' }).click();
    const gaveta = page.getByRole('dialog', { name: 'Importar ficha por JSON' });
    const campo = gaveta.getByLabel('JSON da ficha');

    // NPC é do mestre.
    await campo.fill(JSON.stringify({ formato: 'unipolaris-ficha', versao: 1, tipo: 'NPC', nome: 'Intruso' }));
    await gaveta.getByRole('button', { name: 'Conferir' }).click();
    await expect(gaveta.getByRole('alert')).toContainText('só pode importar o seu próprio PC');

    // PC sem e-mail: o dono é quem está logado.
    await campo.fill(
      JSON.stringify({
        formato: 'unipolaris-ficha',
        versao: 1,
        tipo: 'PC',
        nome,
        sistema: { nivel: 3 },
        itens: [{ nome: 'Cajado', categoria: 'equipamento', dado_arma: 'D6' }],
      }),
    );
    await gaveta.getByRole('button', { name: 'Conferir' }).click();
    const resumo = gaveta.getByRole('region', { name: 'Resumo da importação' });
    await expect(resumo).toContainText(`A ficha será sua: ${JOGADOR_NOVO}.`);
    await expect(resumo.getByLabel('E-mail do jogador dono')).toHaveCount(0);
    await resumo.getByRole('button', { name: 'Importar ficha' }).click();

    await expect(gaveta).toBeHidden();
    await expect(page.locator('.cabecalho-ficha__nome')).toHaveText(nome);
    await expect(page.getByRole('button', { name: 'Importar ficha pronta (JSON)' })).toHaveCount(0);

    const resposta = await fetch(
      `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(JOGADOR_NOVO)}&select=tipo,ativo,nome,ficha_sistema(nivel),itens(nome)`,
      { headers },
    );
    expect(await resposta.json()).toEqual([
      { tipo: 'PC', ativo: true, nome, ficha_sistema: { nivel: 3 }, itens: [{ nome: 'Cajado' }] },
    ]);
  } finally {
    await limpar();
  }
});

test('importação: o playbook é servido pelo app', async ({ request }) => {
  const resposta = await request.get('/playbook-importacao-ficha.md');
  expect(resposta.ok()).toBe(true);
  expect(await resposta.text()).toContain('"formato": "unipolaris-ficha"');
});

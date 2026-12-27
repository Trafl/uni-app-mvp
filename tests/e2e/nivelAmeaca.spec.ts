import { expect, test } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, headersRest, sessaoLocal } from './supabaseLocal';
import { escolherPersonagem, irPara } from './navegacao';

// F14.3: o nível de ameaça vira brasão de caveiras com o nome da faixa, e o
// cartão da lista ganha a aura. O NPC de teste é muito mais forte que qualquer
// PC, então cai em Letal. Criado e apagado via REST com o token do mestre.

const MESTRE = 'unipolaris@gmail.com';

test('nível de ameaça: brasão Letal na lista e no resumo da ficha', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  const sessao = await sessaoLocal(MESTRE);
  const token = String(sessao.access_token);
  const headers = headersRest(token);
  const nome = `E2E Ameaça ${Date.now().toString(36)}`;

  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/personagens?select=id,nome`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'return=representation' },
    body: JSON.stringify({ tipo: 'NPC', nome }),
  });
  if (!resposta.ok) throw new Error(`Falha ao criar NPC: ${await resposta.text()}`);
  const [{ id }] = (await resposta.json()) as { id: string }[];

  try {
    const atributos = await fetch(`${SUPABASE_URL}/rest/v1/atributos_personagem?personagem_id=eq.${id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ valor: 99999 }),
    });
    if (!atributos.ok) throw new Error(`Falha nos atributos: ${await atributos.text()}`);

    // Referência: um PC com poder acima de zero (sem poder, o banco não calcula).
    const pcs = (await (
      await fetch(`${SUPABASE_URL}/rest/v1/personagens?tipo=eq.PC&select=id,nome,atributos_personagem(valor)`, { headers })
    ).json()) as { id: string; nome: string; atributos_personagem: { valor: number }[] }[];
    const referencia = pcs.find((pc) => pc.atributos_personagem.reduce((soma, a) => soma + a.valor, 0) > 0);
    test.skip(!referencia, 'Nenhum PC com atributos para servir de referência.');

    await page.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
      chaveSessao(),
      JSON.stringify(sessao),
    ]);
    await page.goto('/');
    await irPara(page, 'Fichas');
    await page.getByRole('tab', { name: 'NPCs' }).click();
    await escolherPersonagem(page.getByLabel('Referência de ameaça'), referencia!.nome);

    const cartao = page.getByRole('button', { name: new RegExp(nome) });
    const brasao = cartao.getByRole('img', { name: 'Ameaça: Letal (5 de 5)' });
    await expect(brasao).toBeVisible();
    await expect(brasao).toHaveAttribute('data-faixa', 'letal');
    // Aura: a borda do cartão fica na cor da faixa letal.
    await expect(cartao).toHaveCSS('border-top-color', 'rgb(220, 38, 38)');

    await cartao.click();
    const resumo = page.locator('.ficha-ameaca');
    await expect(resumo).toHaveAttribute('data-faixa', 'letal');
    await expect(resumo.getByRole('img', { name: 'Ameaça: Letal (5 de 5)' })).toBeVisible();
  } finally {
    await fetch(`${SUPABASE_URL}/rest/v1/personagens?id=eq.${id}`, { method: 'DELETE', headers });
  }
});

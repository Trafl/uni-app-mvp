import { expect, test } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, headersRest, sessaoLocal } from './supabaseLocal';
import { escolherPersonagem, irPara } from './navegacao';

// F16.13: o nível de ameaça é uma insígnia com o nome, o cartão da lista ganha a
// aura, e tocar na insígnia abre a legenda sem abrir a ficha. O NPC de teste é
// muito mais forte que qualquer PC, então é Deus. Criado e apagado via REST com o
// token do mestre.

const MESTRE = 'unipolaris@gmail.com';

test('nível de ameaça: insígnia na lista e na ficha, com a legenda', async ({ page }) => {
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

    const linha = page.locator('.ficha-linha', { hasText: nome });
    const cartao = linha.getByRole('button', { name: new RegExp(nome) });
    const insignia = linha.getByRole('button', { name: 'Ameaça: Deus (7 de 7)' });
    await expect(insignia).toBeVisible();
    await expect(insignia).toHaveAttribute('data-faixa', 'deus');
    // Aura: a borda do cartão fica na cor do nível.
    await expect(cartao).toHaveCSS('border-top-color', 'rgb(192, 132, 252)');

    // A legenda, com os números da referência e a marca de quem foi tocado.
    const poder = referencia!.atributos_personagem.reduce((soma, a) => soma + a.valor, 0);
    await insignia.click();
    const legenda = page.getByRole('dialog', { name: 'Níveis de ameaça' });
    await expect(legenda).toContainText(`Poder total da referência: ${poder.toLocaleString('pt-BR')}.`);
    await expect(legenda.getByRole('listitem')).toHaveCount(7);
    const deus = legenda.getByRole('listitem').first();
    await expect(deus).toContainText(`${nome} está aqui`);
    await expect(deus).toContainText(`${(poder * 5).toLocaleString('pt-BR')} ou mais`);
    await legenda.getByRole('button', { name: 'Fechar' }).click();
    await expect(legenda).toHaveCount(0);
    await expect(insignia).toBeFocused();

    // Pelo botão, a mesma legenda, sem ninguém marcado.
    await page.getByRole('button', { name: 'Entenda os níveis' }).click();
    await expect(legenda.getByRole('listitem')).toHaveCount(7);
    await expect(legenda).not.toContainText('está aqui');
    await page.keyboard.press('Escape');

    await cartao.click();
    const resumo = page.locator('.ficha-ameaca');
    await expect(resumo).toHaveAttribute('data-faixa', 'deus');
    await expect(resumo.getByRole('button', { name: 'Ameaça: Deus (7 de 7)' })).toBeVisible();
  } finally {
    await fetch(`${SUPABASE_URL}/rest/v1/personagens?id=eq.${id}`, { method: 'DELETE', headers });
  }
});

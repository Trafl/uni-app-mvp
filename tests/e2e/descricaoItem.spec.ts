import { expect, test } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, headersRest, sessaoLocal } from './supabaseLocal';

// O poder especial costuma estar só na descrição: na sub-aba Itens da ficha ela
// aparece sem clique, no painel Equipamentos e no de Itens.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');

for (const largura of [390, 1280]) {
  test(`sub-aba Itens a ${largura} px: a descrição do equipamento e do item está à vista`, async ({ page }) => {
    test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');
    const headers = headersRest(String((await sessaoLocal(MESTRE)).access_token));
    const marca = Date.now().toString(36).slice(-6).toUpperCase();
    const ids = [`EQD1${marca}`, `EQD2${marca}`, `EQD3${marca}`];
    const itens = `${SUPABASE_URL}/rest/v1/itens`;
    try {
      const busca = await fetch(
        `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(JOGADOR!)}&tipo=eq.PC&ativo=eq.true&select=id`,
        { headers },
      );
      const pc = ((await busca.json()) as { id: string }[])[0];
      test.skip(!pc, 'Jogador sem PC ativo.');
      const base = { personagem_id: pc.id, ativo: true, bonus: '' };
      const criacao = await fetch(itens, {
        method: 'POST',
        headers,
        body: JSON.stringify([
          { ...base, id: ids[0], nome: `Lâmina ${marca}`, categoria: 'equipamento', bonus: '+25%', descricao_md: 'Uma vez por dia, **corta a sombra** do alvo.' },
          { ...base, id: ids[1], nome: `Elmo ${marca}`, categoria: 'equipamento', descricao_md: '' },
          { ...base, id: ids[2], nome: `Frasco ${marca}`, categoria: 'item', descricao_md: 'Guarda a última luz do dia.' },
        ]),
      });
      expect(criacao.ok, await criacao.text()).toBeTruthy();

      await page.setViewportSize({ width: largura, height: 844 });
      const sessao = await sessaoLocal(JOGADOR!);
      await page.addInitScript(
        ([chave, valor]) => window.localStorage.setItem(chave, valor),
        [chaveSessao(), JSON.stringify(sessao)],
      );
      await page.goto('/');
      await page.getByRole('tab', { name: 'Itens', exact: true }).click();

      const equipamentos = page.locator('[data-painel-id="equipamentos"]');
      const lamina = equipamentos.locator('.aba-itens__item', { hasText: `Lâmina ${marca}` });
      await expect(lamina.locator('.item-descricao')).toHaveText('Uma vez por dia, corta a sombra do alvo.');
      await expect(lamina.locator('.item-descricao strong')).toHaveText('corta a sombra');
      await expect(lamina.locator('.item-descricao')).toBeVisible();
      // Sem descrição, não sobra caixa vazia.
      await expect(
        equipamentos.locator('.aba-itens__item', { hasText: `Elmo ${marca}` }).locator('.item-descricao'),
      ).toHaveCount(0);
      await expect(
        page.locator('[data-painel-id="itens"] .aba-itens__item', { hasText: `Frasco ${marca}` }).locator('.item-descricao'),
      ).toHaveText('Guarda a última luz do dia.');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      await lamina.scrollIntoViewIfNeeded();
      await page.screenshot({ path: test.info().outputPath('itens.png') });
    } finally {
      await fetch(`${itens}?id=in.(${ids.join(',')})`, { method: 'DELETE', headers });
    }
  });
}

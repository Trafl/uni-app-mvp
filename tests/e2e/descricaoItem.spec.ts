import { expect, test } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, enviarImagemTeste, envLocal, headersRest, sessaoLocal } from './supabaseLocal';

// O poder especial costuma estar só na descrição: na sub-aba Itens da ficha ela
// aparece sem clique, no painel Equipamentos e no de Itens. O equipamento
// ativo mostra também o ícone dele (F21.4).

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');

for (const largura of [390, 1280]) {
  test(`sub-aba Itens a ${largura} px: o ícone do equipamento e as descrições estão à vista`, async ({ page }) => {
    test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');
    const headers = headersRest(String((await sessaoLocal(MESTRE)).access_token));
    const marca = Date.now().toString(36).slice(-6).toUpperCase();
    const ids = [`EQD1${marca}`, `EQD2${marca}`, `EQD3${marca}`];
    const itens = `${SUPABASE_URL}/rest/v1/itens`;
    let midiaId: string | null = null;
    try {
      const busca = await fetch(
        `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(JOGADOR!)}&tipo=eq.PC&ativo=eq.true&select=id`,
        { headers },
      );
      const pc = ((await busca.json()) as { id: string }[])[0];
      test.skip(!pc, 'Jogador sem PC ativo.');
      midiaId = await enviarImagemTeste(String((await sessaoLocal(JOGADOR!)).access_token), `E2E Lâmina ${marca}`, 'e2e-lamina');
      const base = { personagem_id: pc.id, ativo: true, bonus: '', midia_id: null };
      const criacao = await fetch(itens, {
        method: 'POST',
        headers,
        body: JSON.stringify([
          { ...base, id: ids[0], nome: `Lâmina ${marca}`, categoria: 'equipamento', bonus: '+25%', midia_id: midiaId, descricao_md: 'Uma vez por dia, **corta a sombra** do alvo.' },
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
      // O ícone carrega e aparece inteiro, à esquerda do nome.
      const icone = lamina.getByRole('img', { name: `Ícone de Lâmina ${marca}` });
      await expect(icone).toBeVisible();
      await expect.poll(() => icone.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
      const [caixaIcone, caixaNome] = [await icone.boundingBox(), await lamina.locator('h4').boundingBox()];
      expect(caixaIcone!.width).toBe(64);
      expect(caixaIcone!.x + caixaIcone!.width).toBeLessThan(caixaNome!.x);
      // Sem imagem, a armadura apagada guarda o lugar.
      const elmo = equipamentos.locator('.aba-itens__item', { hasText: `Elmo ${marca}` });
      await expect(elmo.locator('.equipamento-ativo__quadro--vazio svg')).toBeVisible();
      await expect(elmo.getByRole('img')).toHaveCount(0);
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
      if (midiaId) {
        const busca = await fetch(
          `${SUPABASE_URL}/rest/v1/midias?id=eq.${midiaId}&select=bucket_id,caminho_storage,caminho_miniatura`,
          { headers },
        );
        const [midia] = (await busca.json()) as {
          bucket_id: string;
          caminho_storage: string;
          caminho_miniatura: string | null;
        }[];
        await fetch(`${SUPABASE_URL}/rest/v1/rpc/apagar_midia`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ p_midia: midiaId }),
        });
        if (midia) {
          await fetch(`${SUPABASE_URL}/storage/v1/object/${midia.bucket_id}`, {
            method: 'DELETE',
            headers,
            body: JSON.stringify({ prefixes: [midia.caminho_storage, midia.caminho_miniatura].filter(Boolean) }),
          });
        }
      }
    }
  });
}

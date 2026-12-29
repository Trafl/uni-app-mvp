import { expect, test, type Page } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  apagarPersonagens,
  chaveSessao,
  envLocal,
  garantirPcAtivo,
  headersRest,
  sessaoLocal,
} from './supabaseLocal';
import { irPara } from './navegacao';

// F16.8 (dado e retrato), F16.10 (sem castelo nem planeta), F17.2 (o jogador
// não vê a ameaça do próprio PC) e F17.6 (nem o próprio PC em Personagens).
// O nível de ameaça é respondido pelo teste: assim todo alvo teria brasão, e o
// que some é por decisão da tela, não por falta de atributos no banco.

const MESTRE = 'unipolaris@gmail.com';
const JOGADOR = envLocal('UNI_EMAIL');
const DONO_OUTRO = 'e2e.ajustes@exemplo.com';

async function entrar(page: Page, email: string) {
  await page.route('**/rest/v1/rpc/nivel_ameaca', (rota) =>
    rota.request().method() === 'POST' ? rota.fulfill({ json: 4 }) : rota.fallback(),
  );
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(await sessaoLocal(email))],
  );
  await page.goto('/');
}

test.describe('ajustes rápidos da ficha', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !JOGADOR, 'Supabase local ou UNI_EMAIL não configurado.');

  test('jogador: sem ameaça no próprio PC e sem ele na lista de Personagens', async ({ page }) => {
    const meuId = await garantirPcAtivo(JOGADOR!, 'PC de teste E2E');
    const headers = headersRest(String((await sessaoLocal(MESTRE)).access_token));
    const sufixo = Date.now().toString(36);
    const criados: string[] = [];

    async function criarPc(nome: string, dono: string, ativo: boolean) {
      const resposta = await fetch(`${SUPABASE_URL}/rest/v1/personagens?select=id,nome`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=representation' },
        body: JSON.stringify({ tipo: 'PC', nome, dono_email: dono, ativo }),
      });
      const corpo = await resposta.text();
      expect(resposta.ok, corpo).toBeTruthy();
      criados.push((JSON.parse(corpo) as { id: string }[])[0].id);
    }

    try {
      const autorizacao = await fetch(`${SUPABASE_URL}/rest/v1/usuarios_autorizados`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({ email: DONO_OUTRO, papel: 'jogador' }),
      });
      expect(autorizacao.ok, await autorizacao.text()).toBeTruthy();
      await criarPc(`E2E Outro ${sufixo}`, DONO_OUTRO, true);
      await criarPc(`E2E Antigo ${sufixo}`, JOGADOR!, false);
      const [meu] = (await (
        await fetch(`${SUPABASE_URL}/rest/v1/personagens?id=eq.${meuId}&select=nome`, { headers })
      ).json()) as { nome: string }[];

      await entrar(page, JOGADOR!);
      // Ficha: o Poder total continua, o nível de ameaça não aparece.
      await expect(page.locator('.ficha-ameaca')).toContainText('Poder total');
      await expect(page.locator('.brasao-ameaca')).toHaveCount(0);

      await irPara(page, 'Personagens');
      const busca = page.getByLabel('Buscar por nome');
      await busca.fill(`E2E Outro ${sufixo}`);
      const outro = page.locator('.ficha-linha', { hasText: `E2E Outro ${sufixo}` });
      await expect(outro.locator('.brasao-ameaca')).toBeVisible();

      // O PC vivo não está na lista; o arquivado está em Arquivados, sem ameaça.
      await busca.fill(meu.nome);
      await expect(page.locator('.ficha-item strong').getByText(meu.nome, { exact: true })).toHaveCount(0);
      await page.getByRole('tab', { name: 'Arquivados' }).click();
      await busca.fill(`E2E Antigo ${sufixo}`);
      const antigo = page.locator('.ficha-item', { hasText: `E2E Antigo ${sufixo}` });
      await expect(antigo).toBeVisible();
      await antigo.click();
      await expect(page.getByRole('heading', { name: `E2E Antigo ${sufixo}` })).toBeVisible();
      await expect(page.locator('.brasao-ameaca')).toHaveCount(0);
    } finally {
      for (const id of criados) {
        await apagarPersonagens(`id=eq.${id}`, headers);
      }
    }
  });

  test('mestre: continua vendo o nível de ameaça na ficha de um PC', async ({ page }) => {
    await garantirPcAtivo(JOGADOR!, 'PC de teste E2E');
    await entrar(page, MESTRE);
    await irPara(page, 'Fichas');
    await page.locator('.ficha-item').first().click();
    await expect(page.locator('.ficha-ameaca .brasao-ameaca')).toBeVisible();
  });

  test('dado inteiro, retrato sem esticar e cabeçalho sem ilustração', async ({ page }) => {
    await garantirPcAtivo(JOGADOR!, 'PC de teste E2E');
    await entrar(page, JOGADOR!);

    // No computador a coluna do cartão é ainda mais estreita que no celular.
    const dado = page.locator('.atributo-card__campo select').first();
    for (const width of [1280, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await dado.scrollIntoViewIfNeeded();
      const medida = await dado.evaluate((el) => {
        const estilo = getComputedStyle(el);
        const ctx = document.createElement('canvas').getContext('2d')!;
        ctx.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
        const livre = el.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight);
        return { livre, texto: ctx.measureText('D100').width };
      });
      expect(medida.texto, `${width} px: ${JSON.stringify(medida)}`).toBeLessThanOrEqual(medida.livre);
    }

    // Rolado, o cabeçalho vira a faixa compacta, sem retrato: volta ao alto.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('.cabecalho-ficha__retrato')).toBeVisible();

    // Fotos em pé, deitada e quadrada no lugar do retrato.
    for (const [largura, altura] of [[60, 120], [120, 60], [80, 80]]) {
      // A troca, a medida e a volta acontecem no mesmo passo, sem o React no meio.
      const caixa = await page.evaluate(
        async ([l, a]) => {
          const tela = document.createElement('canvas');
          tela.width = l;
          tela.height = a;
          const foto = document.createElement('img');
          foto.className = 'imagem-ficha imagem-ficha--retrato imagem-ficha--grande';
          foto.src = tela.toDataURL();
          await foto.decode();
          const moldura = document.querySelector('.cabecalho-ficha__retrato')!;
          const originais = [...moldura.childNodes];
          moldura.replaceChildren(foto);
          const f = foto.getBoundingClientRect();
          const m = moldura.getBoundingClientRect();
          const medidas = {
            ajuste: getComputedStyle(foto).objectFit,
            proporcao: f.width / f.height,
            desvioX: f.left + f.width / 2 - (m.left + m.width / 2),
            desvioY: f.top + f.height / 2 - (m.top + m.height / 2),
          };
          moldura.replaceChildren(...originais);
          return medidas;
        },
        [largura, altura],
      );
      expect(caixa.ajuste).toBe('cover');
      expect(caixa.proporcao).toBeCloseTo(1, 1);
      expect(Math.abs(caixa.desvioX)).toBeLessThan(1);
      expect(Math.abs(caixa.desvioY)).toBeLessThan(1);
    }

    for (const era of ['medieval', 'cosmico']) {
      const fundo = await page.evaluate((valor) => {
        document.documentElement.dataset.era = valor;
        return getComputedStyle(document.querySelector('.cabecalho-ficha')!).backgroundImage;
      }, era);
      expect(fundo).not.toContain('url(');
      expect(fundo).toContain('gradient');
    }
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sobra).toBeLessThanOrEqual(0);
  });
});

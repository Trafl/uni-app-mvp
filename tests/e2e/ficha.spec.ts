import { expect, test } from '@playwright/test';
import { CHAVE_PUBLICA, SUPABASE_URL, chaveSessao, envLocal, headersRest, sessaoLocal } from './supabaseLocal';

// Fluxo da ficha (F2R.12): preencher atributos, ver os passivos calculados e
// restaurar uma versão. Precisa do Supabase local no ar e de um usuário de
// jogador com senha definida em auth.users (login por e-mail/senha; a tela só
// oferece Google, então a sessão é injetada direto no localStorage).

const EMAIL = envLocal('UNI_EMAIL');

// Apaga as versões que o teste criou: a nomeada e as "Antes de restaurar"
// que a restauração salva sozinha. O dono pode apagar versões do próprio PC.
async function apagarVersoesDoTeste(token: string, nomeVersao: string, inicio: string) {
  const headers = headersRest(token);
  const busca = await fetch(
    `${SUPABASE_URL}/rest/v1/fichas_versoes?nome=eq.${encodeURIComponent(nomeVersao)}&select=personagem_id`,
    { headers },
  );
  const linhas = (await busca.json()) as Array<{ personagem_id: string }>;
  const personagemId = linhas[0]?.personagem_id;
  if (!personagemId) return;
  const filtro = encodeURIComponent(`(nome.eq.${nomeVersao},and(nome.eq.Antes de restaurar,criado_em.gte.${inicio}))`);
  const resposta = await fetch(
    `${SUPABASE_URL}/rest/v1/fichas_versoes?personagem_id=eq.${personagemId}&or=${filtro}`,
    { method: 'DELETE', headers },
  );
  if (!resposta.ok) throw new Error(`Falha ao apagar versões do teste: ${resposta.status} ${await resposta.text()}`);
}

function cartaoAtributo(page: import('@playwright/test').Page, codigo: string) {
  return page
    .locator('.atributo-card')
    .filter({ has: page.locator('.atributo-card__codigo', { hasText: new RegExp(`^${codigo}$`) }) });
}

test('ficha do jogador: preencher atributos, ver passivos e restaurar versão', async ({ page }) => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !EMAIL, 'Supabase local ou UNI_EMAIL não configurado.');

  const sessao = await sessaoLocal(EMAIL!);
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(sessao)],
  );
  await page.goto('/');

  // Espera a sessão carregar (as abas do jogador só aparecem logado).
  await expect(page.getByLabel('Ficha', { exact: true }).first()).toBeVisible();

  // Jogador sem PC cria a ficha pelo formulário; com PC ativo vai direto para ela.
  const formCriacao = page.locator('#nome-personagem');
  const passivos = page.getByRole('heading', { name: 'Passivos' });
  await expect(formCriacao.or(passivos).first()).toBeVisible();
  if (await formCriacao.isVisible()) {
    await formCriacao.fill('PC de teste E2E');
    await page.getByRole('button', { name: 'Criar ficha' }).click();
  }

  // Passivos calculados aparecem na ficha (spec 5.11).
  await expect(page.getByRole('heading', { name: 'Passivos' })).toBeVisible();
  // O layout salvo (fichaLayout.spec) pode trazer os painéis recolhidos.
  await page.getByRole('button', { name: /Expandir tudo/ }).click();
  await expect(page.getByRole('list', { name: 'Passivos' }).getByText('Poder total')).toBeVisible();

  // Preenche um atributo e salva.
  const cartaoFor = cartaoAtributo(page, 'FOR');
  const campoValor = cartaoFor.locator('.atributo-card__campo').first().locator('input');
  const valorOriginal = await campoValor.inputValue();
  const valorNovo = String(Number.parseInt(valorOriginal || '0', 10) + 50);
  await campoValor.fill(valorNovo);
  await page.getByRole('button', { name: 'Salvar atributos' }).click();
  await expect(page.getByText('Atributos salvos.')).toBeVisible();

  // Versões ficam na sub-aba própria; atributos, no Resumo.
  const resumo = page.getByRole('tab', { name: 'Resumo' });
  const versoes = page.getByRole('tab', { name: 'Versões' });

  // Salva uma versão com o atributo alterado (nome único por execução).
  const nomeVersao = `e2e-antes-da-volta-${Date.now()}`;
  // Margem de 1 minuto para diferença de relógio entre o teste e o banco.
  const inicio = new Date(Date.now() - 60_000).toISOString();
  try {
    await versoes.click();
    await page.locator('#versao-nome').fill(nomeVersao);
    await page.getByRole('button', { name: 'Salvar versão' }).click();
    await expect(page.getByText('Versão salva.')).toBeVisible();

    // Muda o atributo de novo para a restauração ter o que desfazer.
    await resumo.click();
    await campoValor.fill(String(Number.parseInt(valorNovo, 10) + 50));
    await page.getByRole('button', { name: 'Salvar atributos' }).click();
    await expect(page.getByText('Atributos salvos.')).toBeVisible();

    // Restaura a versão e confirma o diálogo.
    await versoes.click();
    page.once('dialog', (dialogo) => void dialogo.accept());
    const itemVersao = page.locator('.editor-versoes__item', { hasText: nomeVersao });
    await itemVersao.getByRole('button', { name: 'Restaurar' }).click();
    await expect(page.getByText('Versão restaurada.')).toBeVisible();

    // O atributo volta ao valor da versão restaurada.
    await resumo.click();
    await expect(campoValor).toHaveValue(valorNovo);

    // Devolve o atributo ao valor original para não sujar a ficha de teste.
    await campoValor.fill(valorOriginal);
    await page.getByRole('button', { name: 'Salvar atributos' }).click();
    await expect(page.getByText('Atributos salvos.')).toBeVisible();
  } finally {
    await apagarVersoesDoTeste(String(sessao.access_token), nomeVersao, inicio);
  }
});

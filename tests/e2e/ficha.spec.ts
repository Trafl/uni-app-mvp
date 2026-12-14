import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Fluxo da ficha (F2R.12): preencher atributos, ver os passivos calculados e
// restaurar uma versão. Precisa do Supabase local no ar e de um usuário de
// jogador com senha definida em auth.users (login por e-mail/senha; a tela só
// oferece Google, então a sessão é injetada direto no localStorage).

function envLocal(nome: string): string | undefined {
  if (process.env[nome]) return process.env[nome];
  try {
    const linha = readFileSync(join(process.cwd(), '.env.local'), 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith(`${nome}=`));
    return linha?.slice(nome.length + 1).trim();
  } catch {
    return undefined;
  }
}

const SUPABASE_URL = envLocal('VITE_SUPABASE_URL');
const CHAVE_PUBLICA = envLocal('VITE_SUPABASE_PUBLISHABLE_KEY');
const EMAIL = envLocal('UNI_EMAIL');
// Senha local do usuário de teste (definida no banco local; nunca versionada).
const SENHA = envLocal('UNI_E2E_SENHA') ?? 'uni-e2e-local';

// Mesma chave que o supabase-js usa por padrão para esta URL.
const CHAVE_SESSAO = SUPABASE_URL
  ? `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`
  : '';

test.beforeAll(() => {
  if (!SUPABASE_URL || !CHAVE_PUBLICA || !EMAIL) {
    throw new Error('Defina VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY e UNI_EMAIL no .env.local.');
  }
});

async function obterSessao() {
  const resposta = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: CHAVE_PUBLICA!, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: SENHA }),
  });
  if (!resposta.ok) {
    throw new Error(`Login de teste falhou (${resposta.status}). O usuário local precisa de senha em auth.users.`);
  }
  return resposta.json() as Promise<Record<string, unknown>>;
}

function cartaoAtributo(page: import('@playwright/test').Page, codigo: string) {
  return page
    .locator('.atributo-card')
    .filter({ has: page.locator('.atributo-card__codigo', { hasText: new RegExp(`^${codigo}$`) }) });
}

test('ficha do jogador: preencher atributos, ver passivos e restaurar versão', async ({ page }) => {
  const sessao = await obterSessao();
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [CHAVE_SESSAO, JSON.stringify(sessao)],
  );
  await page.goto('/');

  // Jogador sem PC cria a ficha pelo formulário; com PC ativo vai direto para ela.
  const formCriacao = page.locator('#nome-personagem');
  if (await formCriacao.isVisible().catch(() => false)) {
    await formCriacao.fill('PC de teste E2E');
    await page.getByRole('button', { name: 'Criar ficha' }).click();
  }

  // Passivos calculados aparecem na ficha (spec 5.11).
  await expect(page.getByRole('heading', { name: 'Passivos' })).toBeVisible();
  await expect(page.getByText('Poder total')).toBeVisible();

  // Preenche um atributo e salva.
  const cartaoFor = cartaoAtributo(page, 'FOR');
  const campoValor = cartaoFor.locator('.atributo-card__campo').first().locator('input');
  const valorOriginal = await campoValor.inputValue();
  const valorNovo = String(Number.parseInt(valorOriginal || '0', 10) + 50);
  await campoValor.fill(valorNovo);
  await page.getByRole('button', { name: 'Salvar atributos' }).click();
  await expect(page.getByText('Atributos salvos.')).toBeVisible();

  // Salva uma versão com o atributo alterado.
  await page.locator('#versao-nome').fill('e2e-antes-da-volta');
  await page.getByRole('button', { name: 'Salvar versão' }).click();
  await expect(page.getByText('Versão salva.')).toBeVisible();

  // Muda o atributo de novo para a restauração ter o que desfazer.
  await campoValor.fill(String(Number.parseInt(valorNovo, 10) + 50));
  await page.getByRole('button', { name: 'Salvar atributos' }).click();
  await expect(page.getByText('Atributos salvos.')).toBeVisible();

  // Restaura a versão e confirma o diálogo.
  page.once('dialog', (dialogo) => void dialogo.accept());
  const itemVersao = page.locator('.editor-versoes__item', { hasText: 'e2e-antes-da-volta' });
  await itemVersao.getByRole('button', { name: 'Restaurar' }).click();
  await expect(page.getByText('Versão restaurada.')).toBeVisible();

  // O atributo volta ao valor da versão restaurada.
  await expect(campoValor).toHaveValue(valorNovo);

  // Devolve o atributo ao valor original para não sujar a ficha de teste.
  await campoValor.fill(valorOriginal);
  await page.getByRole('button', { name: 'Salvar atributos' }).click();
  await expect(page.getByText('Atributos salvos.')).toBeVisible();
});

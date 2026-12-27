import { expect, test, type Browser, type Page } from '@playwright/test';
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

// Contas pelo Códice (F17.9): bases de ficha nova, energia calculada, marca do
// efeito de CON e "Registrar reset". A jogadora e o PC são só deste arquivo.

const MESTRE = 'unipolaris@gmail.com';
const DONA = 'e2e.codice.dona@exemplo.com';
const ITEM = 'E2ECODICE1';
const NOME = `E2E Códice ${Date.now().toString(36)}`;

let mestre: Record<string, string>;
let pcId: string;

async function rest(caminho: string, method: string, corpo?: unknown) {
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    method,
    headers: { ...mestre, Prefer: 'return=representation' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await resposta.text();
  expect(resposta.ok, texto).toBeTruthy();
  return JSON.parse(texto || '[]') as Record<string, unknown>[];
}

async function limpar() {
  await rest(`itens?id=eq.${ITEM}`, 'DELETE');
  await apagarPersonagens('nome=like.E2E Códice *', mestre);
  await rest(`usuarios_autorizados?email=eq.${DONA}`, 'DELETE');
}

async function abrir(browser: Browser, viewport?: { width: number; height: number }): Promise<Page> {
  const sessao = await sessaoLocal(DONA);
  const contexto = await browser.newContext(viewport ? { viewport } : {});
  await contexto.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    chaveSessao(),
    JSON.stringify(sessao),
  ]);
  const pagina = await contexto.newPage();
  await pagina.goto('/');
  return pagina;
}

const barra = (pagina: Page, recurso: string) => pagina.getByRole('progressbar', { name: new RegExp(`^${recurso}`) });
const maximo = (pagina: Page, recurso: string, valor: string) =>
  expect(barra(pagina, recurso)).toHaveAttribute('aria-valuemax', valor);

test.beforeEach(async () => {
  test.skip(!SUPABASE_URL || !CHAVE_PUBLICA, 'Supabase local não configurado.');
  mestre = headersRest(String((await sessaoLocal(MESTRE)).access_token));
  await limpar();
  await rest('usuarios_autorizados', 'POST', [{ email: DONA, papel: 'jogador' }]);
  await garantirUsuarioTeste(DONA);
  const [pc] = await rest('personagens?select=id,nome', 'POST', { tipo: 'PC', nome: NOME, dono_email: DONA, ativo: true });
  pcId = String(pc.id);
});

test.afterEach(async () => {
  if (mestre) await limpar();
});

test('códice: ficha nova, troca de classe, teto de PM e reset', async ({ browser }) => {
  const pagina = await abrir(browser, { width: 390, height: 844 });
  const salvar = pagina.getByRole('button', { name: 'Salvar recursos' });
  const reset = pagina.getByRole('button', { name: 'Registrar reset' });

  // Física nova: 1.200 de Vida, 600 de Estamina, e o piso de 300 de PM para no teto de 100.
  await maximo(pagina, 'Vida', '1200');
  await maximo(pagina, 'Estamina', '600');
  await maximo(pagina, 'PM', '100');
  await expect(pagina.getByLabel('Base de PM')).toHaveCount(0);

  // Trocar a classe troca as bases que ninguém mudou. Reset só com tudo salvo.
  await pagina.getByRole('combobox', { name: 'Classe' }).selectOption('magico');
  await expect(pagina.getByLabel('HP base')).toHaveValue('500');
  await expect(pagina.getByLabel('Estamina base')).toHaveValue('300');
  await expect(pagina.getByLabel('Base de PM')).toHaveValue('600');
  await expect(reset).toBeDisabled();
  await expect(pagina.getByText('Salve os recursos antes de registrar o reset.')).toBeVisible();
  await pagina.getByLabel('Nível', { exact: true }).fill('150');
  await salvar.click();
  await maximo(pagina, 'Vida', String(500 + 75 * 149));

  // PM 600 + 4 × 149 = 1.196; teto 100: excedente 1.096, no limite de +50%.
  const energia = pagina.locator('.orbitas-energia__dados');
  await expect(energia).toContainText('Teto de PM 100');
  await expect(energia).toContainText('Excedente de PM 1.096');
  await expect(energia).toContainText('+50%');

  await reset.click();
  const dialogo = pagina.getByRole('dialog', { name: 'Registrar o 1º reset?' });
  await expect(dialogo).toContainText('500 → 11.675');
  await expect(dialogo).toContainText('600 → 1.196');
  await expect(dialogo).not.toContainText('costuma vir');
  await dialogo.getByRole('button', { name: 'Registrar reset' }).click();
  await expect(pagina.getByText('Reset registrado.')).toBeVisible();
  await expect(pagina.getByLabel('Nível', { exact: true })).toHaveValue('1');
  await maximo(pagina, 'Vida', '12675');
  await maximo(pagina, 'Estamina', '800');
  expect(await rest(`ficha_sistema?personagem_id=eq.${pcId}&select=nivel,resets,hp_base,pm_base,estamina_base`, 'GET'))
    .toEqual([{ nivel: 1, resets: 1, hp_base: 11675, pm_base: 1196, estamina_base: 300 }]);

  // Longe do nível do 2º reset, o diálogo avisa.
  await reset.click();
  await expect(pagina.getByRole('dialog')).toContainText('costuma vir no nível 300');
  await pagina.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
  expect(await pagina.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await pagina.context().close();
});

test('códice: CON de equipamento só conta para Vida e Estamina com a marca', async ({ browser }) => {
  await rest('itens', 'POST', { id: ITEM, nome: 'Anel do Códice', personagem_id: pcId, categoria: 'equipamento', ativo: true });
  await rest('efeitos_item', 'POST', { item_id: ITEM, alvo: 'CON', tipo: 'fixo', valor: 300, ordem: 0 });
  const pagina = await abrir(browser);
  await maximo(pagina, 'Vida', '1200');
  await maximo(pagina, 'Estamina', '600');

  await irPara(pagina, 'Itens');
  const efeitos = pagina.getByRole('group', { name: 'Efeitos de Anel do Códice' });
  await efeitos.getByRole('button', { name: 'Editar efeitos' }).click();
  // A marca do efeito novo só aparece com alvo CON.
  await efeitos.getByLabel('Alvo').selectOption('FOR');
  await expect(efeitos.getByRole('checkbox')).toHaveCount(1);
  await efeitos.getByLabel('Alvo').selectOption('CON');
  await expect(efeitos.getByRole('checkbox')).toHaveCount(2);
  const marca = efeitos.getByRole('checkbox', { name: '+300 CON: conta para Vida e Estamina' });
  await marca.click();
  await expect(marca).toBeChecked();
  await efeitos.getByRole('button', { name: 'Fechar efeitos' }).click();
  await expect(efeitos).toContainText('conta para Vida e Estamina');

  await irPara(pagina, 'Ficha');
  await maximo(pagina, 'Vida', '2700');
  await maximo(pagina, 'Estamina', '3000');
  await pagina.context().close();
});

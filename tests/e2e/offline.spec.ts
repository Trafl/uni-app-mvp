import { expect, test } from '@playwright/test';
import {
  CHAVE_PUBLICA,
  SUPABASE_URL,
  chaveSessao,
  envLocal,
  sessaoLocal,
} from './supabaseLocal';

// F11.2 — cache offline: com o service worker ativo e as respostas já
// buscadas, o app abre sem rede e mostra o último estado (ficha).

const EMAIL = envLocal('UNI_EMAIL');

test.skip(!SUPABASE_URL || !CHAVE_PUBLICA || !EMAIL, 'Supabase local ou UNI_EMAIL não configurado.');

test('offline: app abre sem rede e mostra o último estado', async ({ page }) => {
  test.setTimeout(120_000);
  const sessao = await sessaoLocal(EMAIL!);
  await page.addInitScript(
    ([chave, valor]) => window.localStorage.setItem(chave, valor),
    [chaveSessao(), JSON.stringify(sessao)],
  );
  await page.goto('/');

  // Espera a ficha carregar online e o SW assumir a página.
  await expect(page.getByRole('heading', { name: 'Passivos' })).toBeVisible({
    timeout: 30_000,
  });
  await page.evaluate(() => navigator.serviceWorker.ready);
  // Recarrega uma vez já sob o controle do SW para as respostas REST
  // entrarem no cache de runtime.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Passivos' })).toBeVisible({
    timeout: 30_000,
  });
  await page.waitForTimeout(1_500);

  // Sem rede: o app abre pelo precache e os dados vêm do cache.
  await page.context().setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Passivos' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByRole('list', { name: 'Passivos' }).getByText('Poder total')).toBeVisible();
  await page.context().setOffline(false);
});

import type { Page } from '@playwright/test';

// Destinos que ficam dentro do menu "Mais" (spec de interface v1.0, seção 4.1).
const EM_MAIS = new Set(['Armazém', 'Sistema', 'Relações', 'Anotações']);

// Abre um destino da navegação. Se estiver no menu "Mais", abre o menu antes.
// Usa o rótulo do botão (aria-label) para não confundir com as abas internas da ficha.
export async function irPara(pagina: Page, destino: string): Promise<void> {
  if (EM_MAIS.has(destino)) {
    await pagina.getByRole('button', { name: 'Mais opções' }).first().click();
    // Os itens do menu "Mais" têm role="menuitem" (Shell.tsx).
    await pagina.getByRole('menuitem', { name: destino, exact: true }).first().click();
    return;
  }
  await pagina.getByLabel(destino, { exact: true }).first().click();
}

import type { Locator, Page } from '@playwright/test';

// Destinos que ficam dentro do menu "Mais" (spec de interface v1.0, seção 4.1).
const EM_MAIS = new Set(['Armazém', 'Biblioteca', 'Sistema', 'Relações', 'Anotações', 'Personagens', 'Facções']);

// Abre um destino da navegação. No tablet/mobile, destinos do "Mais" são abertos
// pelo menu; no desktop todas as abas ficam na sidebar (sem botão "Mais").
// Usa o rótulo do botão (aria-label) para não confundir com as abas internas da ficha.
export async function irPara(pagina: Page, destino: string): Promise<void> {
  const botaoMais = pagina.getByRole('button', { name: 'Mais opções' }).first();
  if (EM_MAIS.has(destino) && (await botaoMais.isVisible())) {
    await botaoMais.click();
    // Os itens do menu "Mais" têm role="menuitem" (Shell.tsx).
    await pagina.getByRole('menuitem', { name: destino, exact: true }).first().click();
    return;
  }
  await pagina.getByLabel(destino, { exact: true }).first().click();
}

// Escolhe um personagem num campo com busca (SeletorPersonagem, F17.8):
// digita o nome e toca na linha com o nome exato.
export async function escolherPersonagem(campo: Locator, nome: string): Promise<void> {
  await campo.fill(nome);
  const pagina = campo.page();
  await pagina
    .getByRole('option')
    .filter({ has: pagina.getByText(nome, { exact: true }) })
    .click();
}

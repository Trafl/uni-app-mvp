import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import * as tabelas from './regras/tabelas';
import { ConteudoCalculos } from './Calculos';

// F17.7: cada número das tabelas aparece na cola, e nenhum está digitado no
// texto. Aqui todo número de regras/tabelas.ts vira um valor único; se a cola
// não mostrar algum, ele não veio da tabela (ou a tabela nova ficou de fora).
vi.mock('./regras/tabelas', async (importOriginal) => {
  let proximo = 1000;
  const trocar = (valor: unknown): unknown => {
    if (typeof valor === 'number') return (proximo += 10);
    if (Array.isArray(valor)) return valor.map(trocar);
    if (valor && typeof valor === 'object') {
      return Object.fromEntries(Object.entries(valor).map(([chave, v]) => [chave, trocar(v)]));
    }
    return valor;
  };
  const original = await importOriginal<Record<string, unknown>>();
  return Object.fromEntries(Object.entries(original).map(([nome, valor]) => [nome, trocar(valor)]));
});

// Guardados em décimos: a tela mostra 0,5% onde a tabela tem 5.
const EM_CENTESIMOS = new Set(['CARGA_POR_PONTO']);
const EM_DECIMOS = new Set(['VELOCIDADE_POR_100', 'REDUCAO_POR_100', 'TETO_REDUCAO']);

function numerosDe(valor: unknown, caminho: string): { caminho: string; valor: number }[] {
  if (typeof valor === 'number') return [{ caminho, valor }];
  if (valor && typeof valor === 'object') {
    return Object.entries(valor).flatMap(([chave, v]) => numerosDe(v, `${caminho}.${chave}`));
  }
  return [];
}

describe('números da cola', () => {
  const texto = renderToStaticMarkup(<ConteudoCalculos ficha={null} />).replace(/<[^>]+>/g, ' ');
  const numeros = Object.entries(tabelas).flatMap(([nome, valor]) => numerosDe(valor, nome));

  it('encontra as tabelas trocadas', () => {
    expect(numeros.length).toBeGreaterThan(80);
    expect(new Set(numeros.map((n) => n.valor)).size).toBe(numeros.length);
  });

  it.each(numeros)('$caminho aparece na cola', ({ caminho, valor }) => {
    const tabela = caminho.split('.')[0];
    const casas = EM_CENTESIMOS.has(tabela) ? 2 : 0;
    const mostrado = casas ? valor / 100 : EM_DECIMOS.has(tabela) ? valor / 10 : valor;
    const escrito = mostrado.toLocaleString('pt-BR', { minimumFractionDigits: casas }).replace('.', '\\.');
    expect(texto).toMatch(new RegExp(`(?<![\\d.,])${escrito}(?![\\d]|[.,]\\d)`));
  });
});

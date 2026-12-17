import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { PARES_COMPONENTE, PARES_TEXTO, TOKENS_COR, type NomeToken } from './tokens';

const cssTokens = readFileSync(resolve(__dirname, 'tokens.css'), 'utf-8');

function luminancia(hex: string): number {
  const v = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255);
  const canal = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

function contraste(a: string, b: string): number {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

describe('tokens de cor (spec de interface v1.0, seção 3.1)', () => {
  it('texto normal atinge 4,5:1 sobre os fundos', () => {
    for (const [texto, fundo] of PARES_TEXTO) {
      const razao = contraste(TOKENS_COR[texto], TOKENS_COR[fundo]);
      expect(razao, `${texto} sobre ${fundo}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('componentes e ícones atingem 3:1 sobre os fundos', () => {
    for (const [elemento, fundo] of PARES_COMPONENTE) {
      const razao = contraste(TOKENS_COR[elemento], TOKENS_COR[fundo]);
      expect(razao, `${elemento} sobre ${fundo}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('tokens.css declara os mesmos valores de tokens.ts', () => {
    for (const [nome, valor] of Object.entries(TOKENS_COR) as [NomeToken, string][]) {
      const padrao = new RegExp(`--${nome}:\\s*${valor}`, 'i');
      expect(cssTokens, `--${nome}`).toMatch(padrao);
    }
  });
});
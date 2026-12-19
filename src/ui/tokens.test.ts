/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PARES_COMPONENTE, PARES_TEXTO, TOKENS_COR, type NomeToken } from './tokens';

// Lê todos os CSS de src/ui do disco: no Vitest 2 o ?raw de .css volta vazio,
// e a checagem de var(--x) precisa ver cada arquivo de fato.
const DIR = fileURLToPath(new URL('.', import.meta.url));
const CSS: Record<string, string> = Object.fromEntries(
  readdirSync(DIR)
    .filter((arquivo) => arquivo.endsWith('.css'))
    .map((arquivo) => ['./' + arquivo, readFileSync(join(DIR, arquivo), 'utf8')]),
);

const cssTokens = CSS['./tokens.css'];

// Variáveis definidas pela própria aplicação em JS (style inline), não em CSS.
const DEFINIDAS_EM_JS = new Set(['--aba-ativa-index', '--gaveta-lado']);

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

describe('variáveis CSS da interface', () => {
  const declaradas = (css: string) =>
    new Set(Array.from(css.matchAll(/(--[a-z0-9-]+)\s*:/g), (m) => m[1]));

  it('toda var(--x) usada em src/ui está definida em tokens.css ou no próprio arquivo', () => {
    const emTokens = declaradas(cssTokens);
    const faltando: string[] = [];

    for (const [arquivo, css] of Object.entries(CSS)) {
      if (arquivo === './tokens.css') continue;
      const locais = declaradas(css);
      for (const m of css.matchAll(/var\((--[a-z0-9-]+)/g)) {
        const nome = m[1];
        if (emTokens.has(nome) || locais.has(nome) || DEFINIDAS_EM_JS.has(nome)) continue;
        faltando.push(`${arquivo}: ${nome}`);
      }
    }

    expect(faltando).toEqual([]);
  });
});

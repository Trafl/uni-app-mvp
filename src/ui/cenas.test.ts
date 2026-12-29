/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CENA_DO_DESTINO, escolherCena } from './cenas';
import { TODOS_DESTINOS_JOGADOR, TODOS_DESTINOS_MESTRE } from './destinos';

const DIR = fileURLToPath(new URL('.', import.meta.url));

describe('cena da aba (F16.7)', () => {
  const arquivos = {
    'itens-medieval-topo': 'im-topo',
    'itens-medieval-canto': 'im-canto',
    'itens-cosmico-topo': 'ic-topo',
    'lore-medieval-topo': 'lm-topo',
    'chat-cosmico-topo': 'cc-topo',
    'armazem-medieval-canto': 'am-canto',
  };

  it('escolhe pelo par aba e era', () => {
    expect(escolherCena('itens', 'medieval', arquivos)).toEqual({ era: 'medieval', topo: 'im-topo', canto: 'im-canto' });
    // A peça de canto não se mistura com a da outra era.
    expect(escolherCena('itens', 'cosmico', arquivos)).toEqual({ era: 'cosmico', topo: 'ic-topo', canto: null });
  });

  it('sem a cena da era, usa a da outra; sem nenhuma, só o céu', () => {
    expect(escolherCena('lore', 'cosmico', arquivos)?.topo).toBe('lm-topo');
    expect(escolherCena('chat', 'medieval', arquivos)?.topo).toBe('cc-topo');
    expect(escolherCena('relacoes', 'medieval', arquivos)).toBeNull();
    // Só a peça de canto não faz uma cena.
    expect(escolherCena('armazem', 'medieval', arquivos)).toBeNull();
  });

  it('Lore e Guia dividem a cena; Ficha, Fichas, Facções, Biblioteca e Sistema não têm', () => {
    expect(escolherCena('guia', 'medieval', arquivos)?.topo).toBe('lm-topo');
    const semCena = [...TODOS_DESTINOS_JOGADOR, ...TODOS_DESTINOS_MESTRE].filter((d) => !CENA_DO_DESTINO[d]);
    expect([...new Set(semCena)].sort()).toEqual(['biblioteca', 'faccoes', 'ficha', 'fichas', 'sistema']);
  });

  it('as cenas no app têm nome conhecido e até 60 KB', () => {
    const cenas = [...new Set(Object.values(CENA_DO_DESTINO))].join('|');
    const padrao = new RegExp(`^(${cenas})-(medieval|cosmico)-(topo|canto)\\.webp$`);
    for (const nome of readdirSync(join(DIR, 'cenas')).filter((n) => n !== 'LEIAME.md')) {
      expect(nome).toMatch(padrao);
      expect(statSync(join(DIR, 'cenas', nome)).size, nome).toBeLessThanOrEqual(60 * 1024);
    }
  });
});

describe('estrelas do céu (F16.7)', () => {
  // Largura e altura de um PNG, em pixels da arte; na tela, o dobro.
  const medida = (nome: string) => {
    const bytes = readFileSync(join(DIR, 'ceu', `${nome}.png`));
    return [bytes.readUInt32BE(16) * 2, bytes.readUInt32BE(20) * 2];
  };

  it('as camadas não se repetem juntas, nem a em cruz dentro de uma tela', () => {
    const camadas = ['longe', 'perto', 'cruz'].map((n) => medida(`ceu-estrelas-${n}`));
    expect(new Set(camadas.map(([l]) => l)).size).toBe(3);
    expect(new Set(camadas.map(([, a]) => a)).size).toBe(3);
    // As em cruz são as que o olho reconhece: uma tela de 2560 × 1440 não vê a mesma duas vezes.
    expect(camadas[2][0]).toBeGreaterThanOrEqual(2560);
    expect(camadas[2][1]).toBeGreaterThanOrEqual(1440);
  });

  it('o CSS mostra cada camada no tamanho da arte, sem esticar', () => {
    const css = readFileSync(join(DIR, 'Ceu.css'), 'utf8');
    for (const nome of ['longe', 'perto', 'cruz']) {
      const [largura, altura] = medida(`ceu-estrelas-${nome}`);
      expect(css).toMatch(new RegExp(`ceu-estrelas-${nome}\\.png'\\) [^/]+ / ${largura}px ${altura}px`));
    }
  });
});

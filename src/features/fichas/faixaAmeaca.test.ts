import { describe, expect, it } from 'vitest';
import { faixaParaNivelAmeaca, rotuloAmeaca } from './faixaAmeaca';

describe('faixaParaNivelAmeaca', () => {
  it.each([
    [-1, 'inofensivo', 1],
    [-0.5, 'inofensivo', 1],
    [-0.49, 'fraco', 2],
    [-0.15, 'equilibrado', 3],
    [0, 'equilibrado', 3],
    [0.25, 'perigoso', 4],
    [0.6, 'perigoso', 4],
    [0.61, 'letal', 5],
    [1, 'letal', 5],
  ])('%s cai na faixa %s com %s caveiras', (nivel, chave, caveiras) => {
    expect(faixaParaNivelAmeaca(nivel)).toMatchObject({ chave, caveiras });
  });

  it('sem valor não há faixa', () => {
    expect(faixaParaNivelAmeaca(null)).toBeNull();
    expect(faixaParaNivelAmeaca(Number.NaN)).toBeNull();
  });

  it('o rótulo acessível diz o nome e as caveiras', () => {
    expect(rotuloAmeaca(faixaParaNivelAmeaca(0.9)!)).toBe('Ameaça: Letal (5 de 5)');
  });
});

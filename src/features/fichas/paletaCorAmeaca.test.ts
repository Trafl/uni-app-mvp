import chroma from 'chroma-js';
import { describe, expect, it } from 'vitest';
import { corParaNivelAmeaca } from './paletaCorAmeaca';

describe('corParaNivelAmeaca', () => {
  it.each([
    [-1, '#bfdbfe'],
    [-0.631, '#60a5fa'],
    [-0.5, '#2563eb'],
    [-0.428, '#1e3a8a'],
    [0, '#16a34a'],
    [0.239, '#14532d'],
    [0.428, '#fca5a5'],
    [0.5, '#ef4444'],
    [0.631, '#b91c1c'],
    [1, '#7f1d1d'],
  ])('usa a cor prevista no ponto %s', (nivel, cor) => {
    expect(corParaNivelAmeaca(nivel)).toBe(cor);
  });

  it('retorna sem cor quando o cálculo não produziu um nível', () => {
    expect(corParaNivelAmeaca(null)).toBeNull();
  });

  it('limita valores fora do intervalo da escala', () => {
    expect(corParaNivelAmeaca(-2)).toBe(corParaNivelAmeaca(-1));
    expect(corParaNivelAmeaca(2)).toBe(corParaNivelAmeaca(1));
  });

  it('interpola em LAB, mantendo a transição entre verde escuro e vermelho claro', () => {
    const nivelMedio = (0.239 + 0.428) / 2;
    const corEsperada = chroma.mix('#14532d', '#fca5a5', 0.5, 'lab').hex().toLowerCase();

    expect(corParaNivelAmeaca(0.239)).toBe('#14532d');
    expect(corParaNivelAmeaca(0.428)).toBe('#fca5a5');
    expect(corParaNivelAmeaca(nivelMedio)).toBe(corEsperada);
    expect(
      chroma.deltaE(
        corParaNivelAmeaca(nivelMedio - 0.0001)!,
        corParaNivelAmeaca(nivelMedio + 0.0001)!,
      ),
    ).toBeLessThan(0.1);
  });

  it('recusa níveis que não são números finitos', () => {
    expect(() => corParaNivelAmeaca(Number.NaN)).toThrow(RangeError);
    expect(() => corParaNivelAmeaca(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

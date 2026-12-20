import { describe, expect, it } from 'vitest';
import { porcentagemRecurso } from './AnelRecurso';
import { fracoesRadar, pontoNoEixo } from './RadarAtributos';

describe('porcentagemRecurso (anéis do cabeçalho, F14.2)', () => {
  it('arredonda o atual sobre o máximo', () => {
    expect(porcentagemRecurso(4200, 6000)).toBe(70);
    expect(porcentagemRecurso(264, 440)).toBe(60);
  });

  it('fica entre 0 e 100, inclusive com Estamina negativa ou acima do máximo', () => {
    expect(porcentagemRecurso(-10, 100)).toBe(0);
    expect(porcentagemRecurso(150, 100)).toBe(100);
  });

  it('máximo zero dá 0%', () => {
    expect(porcentagemRecurso(0, 0)).toBe(0);
  });
});

describe('radar dos atributos (F14.2)', () => {
  it('o maior atributo encosta na borda e os outros são proporcionais', () => {
    expect(fracoesRadar([100, 50, 0, 200])).toEqual([0.5, 0.25, 0, 1]);
  });

  it('tudo zero ou negativo fica no centro', () => {
    expect(fracoesRadar([0, -5, 0])).toEqual([0, 0, 0]);
  });

  it('o primeiro eixo fica no alto e o seguinte gira no sentido horário', () => {
    const [x0, y0] = pontoNoEixo(0, 8, 1);
    expect(x0).toBeCloseTo(170);
    expect(y0).toBeCloseTo(30);
    const [x2, y2] = pontoNoEixo(2, 8, 1);
    expect(x2).toBeCloseTo(295);
    expect(y2).toBeCloseTo(155);
  });
});

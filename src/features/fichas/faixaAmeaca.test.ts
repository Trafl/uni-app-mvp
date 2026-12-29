import { describe, expect, it } from 'vitest';
import { FAIXAS_AMEACA, faixaEmNumeros, faixaEmPalavras, faixaParaNivelAmeaca, rotuloAmeaca } from './faixaAmeaca';

describe('níveis de ameaça', () => {
  it('o banco devolve de 1 a 7, e cada número tem um nível', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map((nivel) => faixaParaNivelAmeaca(nivel)?.nome)).toEqual([
      'Inofensivo',
      'Fraco',
      'Equilibrado',
      'Desafio',
      'Perigoso',
      'Letal',
      'Deus',
    ]);
  });

  it('sem valor, ou fora da escala, não há nível', () => {
    for (const nivel of [null, 0, 8, 2.5, Number.NaN]) expect(faixaParaNivelAmeaca(nivel)).toBeNull();
  });

  it('o rótulo acessível diz o nome e a posição na escala', () => {
    expect(rotuloAmeaca(faixaParaNivelAmeaca(6)!)).toBe('Ameaça: Letal (6 de 7)');
  });

  it('a legenda diz cada nível em palavras', () => {
    expect(FAIXAS_AMEACA.map((faixa) => faixaEmPalavras(faixa))).toEqual([
      'Menos da metade do seu poder',
      'De 50% a 80% do seu poder',
      'Quase o mesmo poder que o seu',
      'De 1,25 a 2 vezes o seu poder',
      'De 2 a 3 vezes o seu poder',
      'De 3 a 5 vezes o seu poder',
      '5 vezes o seu poder ou mais',
    ]);
    expect(faixaEmPalavras(FAIXAS_AMEACA[0], true)).toBe('Menos da metade do poder da referência');
    expect(faixaEmPalavras(FAIXAS_AMEACA[2], true)).toBe('Quase o mesmo poder que o da referência');
  });

  it('e em números, sem buraco nem sobra entre um nível e outro', () => {
    const numeros = (poder: number) => FAIXAS_AMEACA.map((faixa) => faixaEmNumeros(faixa, poder));
    expect(numeros(3000)).toEqual([
      'abaixo de 1.500',
      '1.500 a 2.399',
      '2.400 a 3.749',
      '3.750 a 5.999',
      '6.000 a 8.999',
      '9.000 a 14.999',
      '15.000 ou mais',
    ]);
    // 2.698 × 1,25 = 3.372,5: o primeiro inteiro do Desafio é 3.373.
    expect(numeros(2698)[2]).toBe('2.159 a 3.372');
    expect(numeros(2698)[3]).toBe('3.373 a 5.395');
    expect(numeros(1)).toEqual(['abaixo de 1', '—', '1', '—', '2', '3 a 4', '5 ou mais']);
  });
});

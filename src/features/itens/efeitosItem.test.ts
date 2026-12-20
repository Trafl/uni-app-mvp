import { describe, expect, it } from 'vitest';
import { descreverEfeito, OPCOES_ALVO, rotuloAlvo } from './efeitosItem';

describe('descreverEfeito', () => {
  it('fixo mostra o valor com a unidade do campo', () => {
    expect(descreverEfeito({ alvo: 'CON', tipo: 'fixo', valor: 300 })).toBe('+300 CON');
    expect(descreverEfeito({ alvo: 'reducao_fisica', tipo: 'fixo', valor: 2 })).toBe('+2% Redução física');
    expect(descreverEfeito({ alvo: 'velocidade', tipo: 'fixo', valor: 1.5 })).toBe('+1,5 m/s Velocidade');
    expect(descreverEfeito({ alvo: 'carga', tipo: 'fixo', valor: -5 })).toBe('−5 kg Carga');
  });

  it('percentual diz que é sobre o campo', () => {
    expect(descreverEfeito({ alvo: 'hp', tipo: 'percentual', valor: 10 })).toBe('+10% de HP máximo');
    expect(descreverEfeito({ alvo: 'dano', tipo: 'percentual', valor: 25 })).toBe('+25% de Dano');
    expect(descreverEfeito({ alvo: 'AGI', tipo: 'percentual', valor: -10 })).toBe('−10% de AGI');
  });
});

describe('alvos do editor', () => {
  it('têm os 8 atributos, os 9 passivos e o dano', () => {
    expect(OPCOES_ALVO.map((g) => g.alvos.length)).toEqual([8, 9, 1]);
    expect(rotuloAlvo('reducao_magica')).toBe('Redução mágica');
  });
});

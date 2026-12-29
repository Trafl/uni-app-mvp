import { describe, expect, it } from 'vitest';
import { jaTemEfeito, lerBonus } from './leituraBonus';

describe('lerBonus', () => {
  it('lê atributos, passivos e dano', () => {
    expect(lerBonus('+300 CON, +10% de HP, +2% redução física; -1,5 m/s').efeitos).toEqual([
      { alvo: 'CON', tipo: 'fixo', valor: 300 },
      { alvo: 'hp', tipo: 'percentual', valor: 10 },
      { alvo: 'reducao_fisica', tipo: 'fixo', valor: 2 },
      { alvo: 'velocidade', tipo: 'fixo', valor: -1.5 },
    ]);
  });

  it('aceita nomes por extenso, sem acento e "e" entre os efeitos', () => {
    expect(lerBonus('+50 Força e +5% dano').efeitos).toEqual([
      { alvo: 'FOR', tipo: 'fixo', valor: 50 },
      { alvo: 'dano', tipo: 'percentual', valor: 5 },
    ]);
    expect(lerBonus('+1 acao rapida').efeitos).toEqual([{ alvo: 'acoes_rapidas', tipo: 'fixo', valor: 1 }]);
  });

  it('o que não lê fica listado, sem sumir', () => {
    expect(lerBonus('+25%, brilha no escuro')).toEqual({
      efeitos: [],
      naoLidos: ['+25%', 'brilha no escuro'],
    });
  });

  it('defesa entra na redução física e na mágica', () => {
    expect(lerBonus('+15% de defesa').efeitos).toEqual([
      { alvo: 'reducao_fisica', tipo: 'fixo', valor: 15 },
      { alvo: 'reducao_magica', tipo: 'fixo', valor: 15 },
    ]);
    expect(lerBonus('+2% defesa mágica').efeitos).toEqual([{ alvo: 'reducao_magica', tipo: 'fixo', valor: 2 }]);
  });

  it('texto vazio não sugere nada', () => {
    expect(lerBonus('')).toEqual({ efeitos: [], naoLidos: [] });
    expect(lerBonus(null)).toEqual({ efeitos: [], naoLidos: [] });
    expect(lerBonus('+0 CON').naoLidos).toEqual(['+0 CON']);
  });
});

describe('jaTemEfeito', () => {
  it('compara alvo, tipo e valor', () => {
    const efeitos = [{ alvo: 'CON' as const, tipo: 'fixo' as const, valor: 300 }];
    expect(jaTemEfeito(efeitos, { alvo: 'CON', tipo: 'fixo', valor: 300 })).toBe(true);
    expect(jaTemEfeito(efeitos, { alvo: 'CON', tipo: 'percentual', valor: 300 })).toBe(false);
  });
});

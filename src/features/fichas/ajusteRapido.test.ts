import { describe, expect, it } from 'vitest';
import { aplicarAjuste, lerValorAjuste } from './ajusteRapido';

describe('lerValorAjuste', () => {
  it('vazio, zero e texto inválido não fazem nada', () => {
    expect(lerValorAjuste('')).toBeNull();
    expect(lerValorAjuste('  ')).toBeNull();
    expect(lerValorAjuste('0')).toBeNull();
    expect(lerValorAjuste('abc')).toBeNull();
    expect(lerValorAjuste('1.5')).toBeNull();
  });

  it('lê inteiro e ignora o sinal (o botão decide)', () => {
    expect(lerValorAjuste('7')).toBe(7);
    expect(lerValorAjuste(' 12 ')).toBe(12);
    expect(lerValorAjuste('-3')).toBe(3);
  });
});

describe('aplicarAjuste', () => {
  it('desconta e soma no exemplo da spec (42 → 35)', () => {
    expect(aplicarAjuste({ recurso: 'hp', atual: 42, maximo: 100, valor: '7', operacao: 'menos' })).toBe(35);
    expect(aplicarAjuste({ recurso: 'hp', atual: 35, maximo: 100, valor: '7', operacao: 'mais' })).toBe(42);
  });

  it('campo vazio ou zero não muda nada', () => {
    expect(aplicarAjuste({ recurso: 'hp', atual: 42, maximo: 100, valor: '', operacao: 'menos' })).toBeNull();
    expect(aplicarAjuste({ recurso: 'pm', atual: 10, maximo: 20, valor: '0', operacao: 'mais' })).toBeNull();
  });

  it.each(['hp', 'estamina', 'pm'] as const)('%s não passa do máximo', (recurso) => {
    expect(aplicarAjuste({ recurso, atual: 95, maximo: 100, valor: '20', operacao: 'mais' })).toBe(100);
    expect(aplicarAjuste({ recurso, atual: 100, maximo: 100, valor: '5', operacao: 'mais' })).toBeNull();
  });

  it.each(['hp', 'pm'] as const)('%s não fica abaixo de 0', (recurso) => {
    expect(aplicarAjuste({ recurso, atual: 5, maximo: 100, valor: '20', operacao: 'menos' })).toBe(0);
    expect(aplicarAjuste({ recurso, atual: 0, maximo: 100, valor: '1', operacao: 'menos' })).toBeNull();
  });

  it('estamina aceita negativo', () => {
    expect(aplicarAjuste({ recurso: 'estamina', atual: 10, maximo: 100, valor: '50', operacao: 'menos' })).toBe(-40);
    expect(aplicarAjuste({ recurso: 'estamina', atual: -40, maximo: 100, valor: '10', operacao: 'menos' })).toBe(-50);
    expect(aplicarAjuste({ recurso: 'estamina', atual: -40, maximo: 100, valor: '45', operacao: 'mais' })).toBe(5);
  });

  it('valor atual nulo é o máximo', () => {
    expect(aplicarAjuste({ recurso: 'hp', atual: null, maximo: 60700, valor: '700', operacao: 'menos' })).toBe(60000);
    expect(aplicarAjuste({ recurso: 'pm', atual: null, maximo: 30, valor: '5', operacao: 'mais' })).toBeNull();
  });

  it('valor gravado acima do máximo aparece no máximo, e o ajuste parte dali', () => {
    expect(aplicarAjuste({ recurso: 'hp', atual: 120, maximo: 100, valor: '5', operacao: 'mais' })).toBeNull();
    expect(aplicarAjuste({ recurso: 'hp', atual: 120, maximo: 100, valor: '5', operacao: 'menos' })).toBe(95);
  });
});

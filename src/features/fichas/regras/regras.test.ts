import { describe, expect, it } from 'vitest';
import { meioParaCima, porCem } from './aritmetica';
import { aplicarBonus } from './bonus';
import {
  atributoTemMaestria,
  contarPorAtributo,
  excedeLimiteMaestrias,
  proximoNivel,
} from './maestrias';
import { calcularPassivos } from './passivos';
import { calcularRecursos, niveisGanhos } from './recursos';
import type { AtributoEntrada, MaestriaEntrada } from './tipos';

const trafal: AtributoEntrada[] = [
  { codigo: 'FOR', valor: 435, dado: 'D6' },
  { codigo: 'CON', valor: 530, dado: 'D6' },
  { codigo: 'DES', valor: 620, dado: 'D6' },
  { codigo: 'AGI', valor: 603, dado: 'D6' },
  { codigo: 'INT', valor: 124, dado: 'D4' },
  { codigo: 'VON', valor: 181, dado: 'D4' },
  { codigo: 'PER', valor: 374, dado: 'D6' },
  { codigo: 'CAR', valor: 57, dado: 'D4' },
];

const maestriasTrafal: MaestriaEntrada[] = [
  { atributo: 'AGI', acoesExtras: 1 }, // Corpo Relâmpago
  { atributo: 'DES' },
  { atributo: 'CON' },
  { atributo: 'PER' },
  { atributo: 'INT' },
];

describe('aritmetica', () => {
  it('meioParaCima arredonda metade para cima com conta em inteiros', () => {
    expect(meioParaCima(2145, 100, 1)).toBe(215); // 21,45 -> 21,5
    expect(meioParaCima(2385, 100, 1)).toBe(239); // 23,85 -> 23,9
    expect(meioParaCima(3256, 100, 1)).toBe(326); // 32,56 -> 32,6
    expect(meioParaCima(100, 4, 0)).toBe(25);
  });

  it('porCem aplica pontos por 100 com a taxa em centésimos', () => {
    expect(porCem(435, 75 * 100, 0)).toBe(326); // carga
    expect(porCem(603, 4 * 100, 1)).toBe(241); // velocidade 24,1
    expect(porCem(530, 3 * 100, 1)).toBe(159); // redução física 15,9
  });
});

describe('calcularPassivos (ficha da Trafal)', () => {
  const p = calcularPassivos({ atributos: trafal, maestrias: maestriasTrafal });

  it('reproduz todos os números da ficha', () => {
    expect(p.poderTotal).toBe(2924);
    expect(p.carga).toBe(326);
    expect(p.velocidade).toBe(241);
    expect(p.reducaoFisica).toBe(159);
    expect(p.reducaoMagica).toBe(61);
    expect(p.acoesRapidas).toBe(3);
    expect(p.acoesPorTurno).toBe(3);
  });

  it('mostra bônus efetivo e multiplicador por atributo', () => {
    const porCodigo = Object.fromEntries(p.porAtributo.map((a) => [a.codigo, a]));
    expect(porCodigo.FOR).toMatchObject({ multiplicador: 200, bonusEfetivo: 2, bonusEfetivoComMaestria: false });
    expect(porCodigo.CON).toMatchObject({ multiplicador: 200, bonusEfetivo: 2, bonusEfetivoComMaestria: true });
    expect(porCodigo.INT).toMatchObject({ multiplicador: 130, bonusEfetivo: 1, bonusEfetivoComMaestria: true });
    expect(porCodigo.CAR).toMatchObject({ multiplicador: 130, bonusEfetivo: 1, bonusEfetivoComMaestria: false });
    expect(porCodigo.VON).toMatchObject({ multiplicador: 130, bonusEfetivo: 1, bonusEfetivoComMaestria: false });
  });
});

describe('calcularPassivos (casos extras)', () => {
  it('conta níveis ganhos com 0, 1 e 2 resets', () => {
    expect(niveisGanhos(1, 0)).toBe(0);
    expect(niveisGanhos(127, 1)).toBe(275); // 149 + 126
    expect(niveisGanhos(127, 2)).toBe(574); // 149 + 299 + 126
    expect(niveisGanhos(50, 0)).toBe(49);
  });

  it('pontos de forma sobrescritos recalculam os proporcionais', () => {
    const comOverride = (codigo: AtributoEntrada['codigo'], pontos: number) =>
      trafal.map((a) => (a.codigo === codigo ? { ...a, pontosOverride: pontos } : a));
    const maestriasTodas = CODIGOS_TODOS.map((c) => ({ atributo: c }));

    expect(calcularPassivos({ atributos: comOverride('FOR', 652), maestrias: maestriasTodas }).carga).toBe(489);
    expect(calcularPassivos({ atributos: comOverride('CON', 715), maestrias: maestriasTodas }).reducaoFisica).toBe(215); // 21,5
    expect(calcularPassivos({ atributos: comOverride('CON', 795), maestrias: maestriasTodas }).reducaoFisica).toBe(239); // 23,9
    expect(calcularPassivos({ atributos: comOverride('AGI', 814), maestrias: maestriasTodas }).velocidade).toBe(326); // 32,6
  });

  it('ações rápidas têm teto de 5 no calculado', () => {
    const attrs = trafal.map((a) => (a.codigo === 'DES' ? { ...a, valor: 1000 } : a));
    expect(calcularPassivos({ atributos: attrs }).acoesRapidas).toBe(5);
  });

  it('dado vazio devolve null no que depende dele', () => {
    const attrs = trafal.map((a) => (a.codigo === 'AGI' ? { ...a, dado: '' } : a));
    const p = calcularPassivos({ atributos: attrs });
    const agi = p.porAtributo.find((a) => a.codigo === 'AGI');
    expect(agi).toMatchObject({ multiplicador: null, bonusEfetivo: null });
    expect(p.acoesPorTurno).toBeNull();
    expect(p.carga).toBe(326); // não depende de dado
  });

  it('reconhece dado em minúsculas e textos inválidos viram vazio', () => {
    const attrs = trafal.map((a) => (a.codigo === 'FOR' ? { ...a, dado: 'd20' } : a));
    const p = calcularPassivos({ atributos: attrs });
    expect(p.porAtributo.find((a) => a.codigo === 'FOR')?.multiplicador).toBe(650);
    const invalido = trafal.map((a) => (a.codigo === 'FOR' ? { ...a, dado: 'D7' } : a));
    expect(calcularPassivos({ atributos: invalido }).porAtributo.find((a) => a.codigo === 'FOR')?.multiplicador).toBeNull();
  });
});

const CODIGOS_TODOS: AtributoEntrada['codigo'][] = [
  'FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR',
];

describe('calcularRecursos (ficha da Trafal)', () => {
  const r = calcularRecursos({
    nivel: 127,
    resets: 1,
    classeTipo: 'fisico',
    hpBase: 2200,
    estaminaBase: 1480,
    atributos: trafal,
  });

  it('reproduz HP, Estamina e PM', () => {
    expect(r.hpMaximo).toBe(60700);
    expect(r.estaminaMaxima).toBe(8280);
    expect(r.pmMaximo).toBe(305);
  });

  it('detalha cada parcela', () => {
    expect(r.hp).toEqual({ base: 2200, porNivel: 55000, porConstituicao: 2500, porReset: 1000 });
    expect(r.estamina).toEqual({ base: 1480, porNivel: 6300, porReset: 500 });
    expect(r.pm).toEqual({ atributos: 305, porNivelMagico: 0 });
  });
});

describe('calcularRecursos (casos extras)', () => {
  const base = {
    resets: 0,
    classeTipo: 'fisico' as const,
    hpBase: 100,
    estaminaBase: 200,
    atributos: trafal,
  };

  it('nível 1 sem reset: HP base + 500 por 100 de CON', () => {
    const attrs = trafal.map((a) => (a.codigo === 'CON' ? { ...a, valor: 250 } : a));
    const r = calcularRecursos({ ...base, nivel: 1, atributos: attrs });
    expect(r.hpMaximo).toBe(100 + 500 * 2);
    expect(r.estaminaMaxima).toBe(200);
  });

  it('classe mágica usa 75 de HP e 40 de Estamina por nível e +4 de PM', () => {
    const r = calcularRecursos({ ...base, nivel: 10, classeTipo: 'magico', atributos: trafal });
    // CON 530 -> 2500; INT+VON = 305 + 4*9 = 341
    expect(r.hpMaximo).toBe(100 + 75 * 9 + 2500);
    expect(r.estaminaMaxima).toBe(200 + 40 * 9);
    expect(r.pmMaximo).toBe(305 + 36);
  });

  it('bônus de reset entra sozinho a partir do campo resets', () => {
    const r = calcularRecursos({ ...base, nivel: 1, resets: 3, atributos: trafal });
    // 3 resets: ciclos anteriores somam 149 + 299 + 449 = 897 níveis ganhos.
    expect(r.hpMaximo).toBe(100 + 200 * 897 + 2500 + 3000);
    expect(r.estaminaMaxima).toBe(200 + 1500);
  });
});

describe('aplicarBonus', () => {
  it('soma bônus e devolve calculado, bônus e total', () => {
    const r = aplicarBonus('estamina', 8280, [{ valor: 350, nota: 'Anel do Vigor' }]);
    expect(r).toEqual({ calculado: 8280, bonus: 350, total: 8630 });
  });

  it('aceita bônus negativo', () => {
    const r = aplicarBonus('hp', 1000, [{ valor: -200 }]);
    expect(r.total).toBe(800);
  });

  it('teto de 80% incide sobre o total nos percentuais', () => {
    const r = aplicarBonus('reducao_fisica', 750, [{ valor: 100 }], { tetoTotal: 800 });
    expect(r.total).toBe(800);
    expect(r.bonus).toBe(100);
  });

  it('teto calculado limita antes de somar o bônus (ações rápidas)', () => {
    const r = aplicarBonus('acoes_rapidas', 5, [{ valor: 2 }], { tetoCalculado: 5 });
    expect(r).toEqual({ calculado: 5, bonus: 2, total: 7 });
  });

  it('calculado nulo (dado vazio) mantém total nulo', () => {
    const r = aplicarBonus('acoes_turno', null, [{ valor: 1 }]);
    expect(r).toEqual({ calculado: null, bonus: 1, total: null });
  });
});

describe('maestrias', () => {
  it('calcula o próximo nível com custos 100, 200, 400 e 800', () => {
    expect(proximoNivel({ nivel: 1, pontos: 50 })).toMatchObject({
      proximoNivel: 2, custoProximo: 100, faltaParaProximo: 50, travada: false,
    });
    expect(proximoNivel({ nivel: 2, pontos: 200 })).toMatchObject({ custoProximo: 200, faltaParaProximo: 0 });
    expect(proximoNivel({ nivel: 3, pontos: 0 })).toMatchObject({ custoProximo: 400 });
    expect(proximoNivel({ nivel: 4, pontos: 0 })).toMatchObject({ custoProximo: 800 });
  });

  it('nível 5 fica travado e maestria de reset não ganha pontos', () => {
    expect(proximoNivel({ nivel: 5, pontos: 900 }).travada).toBe(true);
    const reset = proximoNivel({ tipo: 'reset', nivel: 2, pontos: 0 });
    expect(reset).toMatchObject({ travada: true, tipoReset: true, custoProximo: null });
  });

  it('conta maestrias por atributo e detecta o limite de 5', () => {
    const lista = [
      { atributo: 'FOR' as const },
      { atributo: 'FOR' as const },
      { atributo: 'AGI' as const },
    ];
    const contagem = contarPorAtributo(lista);
    expect(contagem.FOR).toBe(2);
    expect(contagem.AGI).toBe(1);
    expect(contagem.CAR).toBe(0);
    expect(atributoTemMaestria(lista, 'FOR')).toBe(true);
    expect(atributoTemMaestria(lista, 'CAR')).toBe(false);
    expect(excedeLimiteMaestrias(contagem)).toEqual([]);
    const seis = Object.fromEntries(
      (['FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR'] as const).map((c) => [
        c,
        c === 'FOR' ? 6 : 0,
      ]),
    ) as Record<AtributoEntrada['codigo'], number>;
    expect(excedeLimiteMaestrias(seis)).toEqual(['FOR']);
  });
});

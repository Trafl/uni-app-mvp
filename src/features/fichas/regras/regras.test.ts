import { describe, expect, it } from 'vitest';
import { centenas, meioParaCima } from './aritmetica';
import { aplicarBonus } from './bonus';
import {
  atributoTemMaestria,
  contarPorAtributo,
  excedeLimiteMaestrias,
  proximoNivel,
} from './maestrias';
import { calcularPassivos } from './passivos';
import { calcularRecursos, excedentePm, registrarReset, tetoPm } from './recursos';
import { CATEGORIAS_ENERGIA, CUSTOS_ESTAMINA, TETO_PM } from './tabelas';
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

  it('conta só centenas fechadas, e negativo é zero', () => {
    expect([0, 99, 100, 199, 435, -150].map(centenas)).toEqual([0, 0, 1, 1, 4, 0]);
  });
});

describe('calcularPassivos (ficha da Trafal)', () => {
  const p = calcularPassivos({ atributos: trafal, maestrias: maestriasTrafal });

  it('reproduz todos os números da ficha', () => {
    expect(p.poderTotal).toBe(2924);
    expect(p.carga).toBe(326);
    expect(p.velocidade).toBe(240);
    expect(p.reducaoFisica).toBe(25);
    expect(p.reducaoMagica).toBe(5);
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
  it('a carga conta ponto a ponto: 0,75 kg por ponto de FOR, meio para cima', () => {
    const carga = (valor: number) => calcularPassivos({ atributos: [{ codigo: 'FOR', valor, dado: '' }] }).carga;
    expect([10, 83, 99, 100, 582, -300].map(carga)).toEqual([8, 62, 74, 75, 437, 0]);
  });

  it('a redução mágica tira a média antes de contar as centenas', () => {
    const magica = (int: number, von: number) =>
      calcularPassivos({ atributos: [{ codigo: 'INT', valor: int, dado: '' }, { codigo: 'VON', valor: von, dado: '' }] }).reducaoMagica;
    expect(magica(150, 50)).toBe(5); // média 100
    expect(magica(150, 49)).toBe(0); // média 99,5
  });

  it('pontos de forma sobrescritos recalculam os passivos', () => {
    const comOverride = (codigo: AtributoEntrada['codigo'], pontos: number) =>
      trafal.map((a) => (a.codigo === codigo ? { ...a, pontosOverride: pontos } : a));
    const maestriasTodas = CODIGOS_TODOS.map((c) => ({ atributo: c }));

    expect(calcularPassivos({ atributos: comOverride('FOR', 652), maestrias: maestriasTodas }).carga).toBe(489);
    expect(calcularPassivos({ atributos: comOverride('CON', 715), maestrias: maestriasTodas }).reducaoFisica).toBe(35); // 3,5%
    expect(calcularPassivos({ atributos: comOverride('CON', 795), maestrias: maestriasTodas }).reducaoFisica).toBe(35); // 795 ainda são 7 centenas
    expect(calcularPassivos({ atributos: comOverride('AGI', 814), maestrias: maestriasTodas }).velocidade).toBe(320); // 32 m/s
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

const luca: AtributoEntrada[] = [
  { codigo: 'FOR', valor: 83, dado: 'D4' },
  { codigo: 'CON', valor: 269, dado: 'D4' },
  { codigo: 'AGI', valor: 586, dado: 'D6' },
  { codigo: 'INT', valor: 795, dado: 'D8' },
  { codigo: 'VON', valor: 366, dado: 'D6' },
];

// Números do item 19 do plano, conferidos com o mestre em 26/12/2026.
describe('calcularRecursos (Trafal e Luca, bases do Códice)', () => {
  it('Trafal: classe Física, nível 127, 1 reset', () => {
    const r = calcularRecursos({
      nivel: 127, resets: 1, classeTipo: 'fisico', hpBase: 32000, estaminaBase: 600, pmBase: 600, atributos: trafal,
    });
    expect([r.hpMaximo, r.estaminaMaxima, r.pmMaximo]).toEqual([60700, 5340, 305]);
    expect(r.hp).toEqual({ base: 32000, porNivel: 25200, porConstituicao: 2500, porReset: 1000 });
    expect(r.estamina).toEqual({ base: 600, porConstituicao: 4240, porReset: 500 });
    // A base de PM não conta na classe Física.
    expect(r.pm).toEqual({ base: 0, atributos: 305, porNivelMagico: 0, noPiso: false });
  });

  it('Luca: classe Mágica, nível 113, 1 reset', () => {
    const r = calcularRecursos({
      nivel: 113, resets: 1, classeTipo: 'magico', hpBase: 11250, estaminaBase: 300, pmBase: 600, atributos: luca,
    });
    expect([r.hpMaximo, r.estaminaMaxima, r.pmMaximo]).toEqual([21650, 2952, 2209]);
    const p = calcularPassivos({ atributos: luca });
    expect([p.carga, p.velocidade, p.reducaoFisica, p.reducaoMagica]).toEqual([62, 200, 10, 25]);
  });
});

describe('calcularRecursos (casos extras)', () => {
  const base = { nivel: 1, resets: 0, classeTipo: 'fisico' as const, hpBase: 1200, estaminaBase: 600, pmBase: 600 };
  const com = (codigo: AtributoEntrada['codigo'], valor: number): AtributoEntrada[] => [{ codigo, valor, dado: '' }];

  it('a Estamina não sobe por nível, e a Vida conta só o ciclo atual', () => {
    const r = calcularRecursos({ ...base, nivel: 50, resets: 3, atributos: [] });
    expect(r.estaminaMaxima).toBe(600 + 1500);
    expect(r.hpMaximo).toBe(1200 + 200 * 49 + 3000);
  });

  it('CON negativa não desconta', () => {
    const r = calcularRecursos({ ...base, atributos: com('CON', -120) });
    expect([r.hpMaximo, r.estaminaMaxima]).toEqual([1200, 600]);
  });

  it('classe Física nunca tem menos de 300 de PM', () => {
    expect(calcularRecursos({ ...base, atributos: com('INT', 299) })).toMatchObject({ pmMaximo: 300, pm: { noPiso: true } });
    expect(calcularRecursos({ ...base, atributos: com('INT', 301) })).toMatchObject({ pmMaximo: 301, pm: { noPiso: false } });
  });
});

describe('teto e excedente de PM', () => {
  it('a tabela vai de 100 a 20.000 e cresce a cada degrau', () => {
    const todos = TETO_PM.flatMap((l) => CATEGORIAS_ENERGIA.map((c) => l[c]));
    expect(todos).toHaveLength(30);
    expect([todos[0], todos[29]]).toEqual([100, 20000]);
    expect([...todos].sort((a, b) => a - b)).toEqual(todos);
    expect([tetoPm(0, 'D'), tetoPm(1, 'C'), tetoPm(4, 'S')]).toEqual([100, 300, 8020]);
  });

  it('exemplo do Códice: teto 300 e PM 360 dão 60 de excedente e +4%', () => {
    expect(excedentePm(360, 300)).toEqual({ quantia: 60, bonus: 4 });
  });

  it('conta degraus completos de 5% e para em +50%', () => {
    expect(excedentePm(314, 300).bonus).toBe(0);
    expect(excedentePm(315, 300).bonus).toBe(1);
    expect(excedentePm(1050, 300).bonus).toBe(50);
    expect(excedentePm(9000, 300).bonus).toBe(50);
    expect(excedentePm(200, 300)).toEqual({ quantia: 0, bonus: 0 });
  });
});

describe('registrarReset', () => {
  it('leva o ganho por nível para as bases, sem mudar a Vida além do reset', () => {
    const antes = { nivel: 150, resets: 0, classe_tipo: 'fisico', hp_base: 2200, pm_base: 600 };
    const depois = registrarReset(antes);
    expect(depois).toEqual({ nivel: 1, resets: 1, hp_base: 32000, pm_base: 600 });
    const vida = (f: { nivel: number; resets: number; hp_base: number }) => calcularRecursos({
      nivel: f.nivel, resets: f.resets, hpBase: f.hp_base, classeTipo: 'fisico', estaminaBase: 600, pmBase: 600, atributos: trafal,
    }).hpMaximo;
    expect(vida(depois) - vida(antes)).toBe(1000);
  });

  it('na classe Mágica, a base de PM também recebe', () => {
    expect(registrarReset({ nivel: 150, resets: 1, classe_tipo: 'magico', hp_base: 11250, pm_base: 600 }))
      .toEqual({ nivel: 1, resets: 2, hp_base: 11250 + 75 * 149, pm_base: 600 + 4 * 149 });
  });
});

it('custos de Estamina do Códice 5.3', () => {
  expect(CUSTOS_ESTAMINA).toEqual([100, 140, 90, 50, 0]);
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

  it('o teto incide sobre o total', () => {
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

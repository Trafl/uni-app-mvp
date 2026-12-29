import { describe, expect, it } from 'vitest';
import { montarVisaoCalculo, type FichaSistema } from '../calculo';
import type { AtributoFicha } from '../atributos';
import {
  aplicarEfeitosAtributos,
  efeitosDeDano,
  parcelasDoPassivo,
  quantiaEfeito,
  type EfeitoEquipamento,
} from './efeitos';
import type { MaestriaEntrada } from './tipos';

// Mesma ficha da Trafal de calculo.test.ts (HP 60.700, redução física 2,5%).
const trafal: AtributoFicha[] = [
  { codigo: 'FOR', valor: 435, dado: 'D6', principal: false, sacrificioPercentual: 0 },
  { codigo: 'CON', valor: 530, dado: 'D6', principal: false, sacrificioPercentual: 0 },
  { codigo: 'DES', valor: 620, dado: 'D6', principal: false, sacrificioPercentual: 0 },
  { codigo: 'AGI', valor: 603, dado: 'D6', principal: false, sacrificioPercentual: 0 },
  { codigo: 'INT', valor: 124, dado: 'D4', principal: false, sacrificioPercentual: 0 },
  { codigo: 'VON', valor: 181, dado: 'D4', principal: false, sacrificioPercentual: 0 },
  { codigo: 'PER', valor: 374, dado: 'D6', principal: false, sacrificioPercentual: 0 },
  { codigo: 'CAR', valor: 57, dado: 'D4', principal: false, sacrificioPercentual: 0 },
];

const maestrias: MaestriaEntrada[] = [
  { atributo: 'AGI', acoesExtras: 1 },
  { atributo: 'DES' },
  { atributo: 'CON' },
  { atributo: 'PER' },
  { atributo: 'INT' },
];

const sistema = {
  personagem_id: 'p1',
  classe_tipo: 'fisico',
  nivel: 127,
  resets: 1,
  hp_base: 32000,
  estamina_base: 600,
  pm_base: 600,
  nivel_energetico: 1,
  categoria_energia: 'A',
} as FichaSistema;

function visao(efeitos: EfeitoEquipamento[], bonus: { campo: string; valor: number }[] = []) {
  const v = montarVisaoCalculo({
    sistema,
    atributos: trafal,
    bonus: bonus.map((b, i) => ({ id: String(i), personagem_id: 'p1', campo: b.campo, valor: b.valor, nota: '', ordem: 0, criado_em: '' })),
    maestrias,
    efeitos,
  });
  return { v, linha: (campo: string) => v.linhas.find((l) => l.campo === campo)! };
}

const ef = (alvo: EfeitoEquipamento['alvo'], tipo: EfeitoEquipamento['tipo'], valor: number, origem = 'Anel'): EfeitoEquipamento => ({
  alvo,
  tipo,
  valor,
  origem,
});

describe('quantiaEfeito', () => {
  it('fixo soma o valor; percentual é sobre a base', () => {
    expect(quantiaEfeito({ tipo: 'fixo', valor: 300 }, 530)).toBe(300);
    expect(quantiaEfeito({ tipo: 'percentual', valor: 10 }, 60700)).toBe(6070);
    expect(quantiaEfeito({ tipo: 'percentual', valor: 10 }, 603)).toBe(60); // 60,3
  });

  it('arredonda meio para longe do zero, também no negativo', () => {
    expect(quantiaEfeito({ tipo: 'percentual', valor: 15 }, 530)).toBe(80); // 79,5
    expect(quantiaEfeito({ tipo: 'percentual', valor: -15 }, 530)).toBe(-80);
    expect(quantiaEfeito({ tipo: 'percentual', valor: 2.5 }, 100)).toBe(3); // 2,5
  });

  it('fixo em décimos: 1,5 m/s vira 15', () => {
    expect(quantiaEfeito({ tipo: 'fixo', valor: 1.5 }, 0, 10)).toBe(15);
  });
});

describe('aplicarEfeitosAtributos', () => {
  it('soma efeitos de vários equipamentos no atributo e guarda a origem', () => {
    const r = aplicarEfeitosAtributos(
      [{ codigo: 'CON', valor: 530, dado: 'D6' }],
      [ef('CON', 'fixo', 300, 'Armadura'), ef('CON', 'percentual', 10, 'Anel'), ef('FOR', 'fixo', 50)],
    );
    expect(r.atributos[0].valor).toBe(883); // 530 + 300 + 53 (10% da base)
    expect(r.detalhe[0]).toMatchObject({ base: 530, efeitos: 353, total: 883 });
    expect(r.detalhe[0].parcelas.map((p) => p.origem)).toEqual(['Armadura', 'Anel']);
  });

  it('com pontos sobrescritos, o efeito entra em cima deles', () => {
    const r = aplicarEfeitosAtributos([{ codigo: 'CON', valor: 530, dado: 'D6', pontosOverride: 700 }], [ef('CON', 'fixo', 100)]);
    expect(r.atributos[0]).toMatchObject({ valor: 530, pontosOverride: 800 });
  });
});

describe('parcelasDoPassivo', () => {
  it('só pega o campo do alvo e converte décimos', () => {
    const p = parcelasDoPassivo('reducao_fisica', 159, [ef('reducao_fisica', 'fixo', 2), ef('hp', 'fixo', 100)]);
    expect(p).toEqual([{ origem: 'Anel', tipo: 'fixo', valor: 2, quantia: 20 }]);
  });

  it('campo sem valor só aceita efeito fixo', () => {
    const p = parcelasDoPassivo('acoes_turno', null, [ef('acoes_turno', 'fixo', 1), ef('acoes_turno', 'percentual', 50)]);
    expect(p.map((x) => x.quantia)).toEqual([1]);
  });
});

describe('montarVisaoCalculo com efeitos de equipamento', () => {
  it('sem efeitos, nada muda', () => {
    const { v, linha } = visao([]);
    expect(linha('hp')).toMatchObject({ calculado: 60700, bonus: 0, total: 60700 });
    expect(v.atributos.find((a) => a.codigo === 'CON')).toMatchObject({ base: 530, total: 530, parcelas: [] });
  });

  it('+300 CON sem a marca aumenta a redução física, mas não Vida nem Estamina', () => {
    const { v, linha } = visao([ef('CON', 'fixo', 300)]);
    expect(linha('hp')).toMatchObject({ calculado: 60700, total: 60700 });
    expect(linha('estamina')).toMatchObject({ calculado: 5340, total: 5340 });
    expect(linha('reducao_fisica')).toMatchObject({ calculado: 25, bonus: 15, total: 40 }); // 4%
    expect(v.atributos.find((a) => a.codigo === 'CON')).toMatchObject({ base: 530, total: 830 });
  });

  it('+300 CON com a marca conta para tudo, mesmo ao lado de outra sem ela', () => {
    const { v, linha } = visao([{ ...ef('CON', 'fixo', 300), contaRecursos: true }, ef('CON', 'fixo', 100)]);
    // CON 830 na Vida e na Estamina: +1.500 e +2.400. CON 930 no resto.
    expect(linha('hp').total).toBe(62200);
    expect(linha('estamina').total).toBe(7740);
    expect(linha('reducao_fisica').total).toBe(45);
    expect(v.atributos.find((a) => a.codigo === 'CON')?.total).toBe(930);
  });

  it('INT de equipamento conta para o PM', () => {
    expect(visao([ef('INT', 'fixo', 50)]).linha('pm').total).toBe(355);
  });

  it('o poder total conta os atributos base', () => {
    const { v } = visao([ef('CON', 'fixo', 300)]);
    expect(v.passivos.poderTotal).toBe(2924);
  });

  it('+10% de HP é sobre o HP sem equipamento, mesmo com +CON de outro', () => {
    const { linha } = visao([{ ...ef('CON', 'fixo', 300, 'Armadura'), contaRecursos: true }, ef('hp', 'percentual', 10, 'Anel')]);
    expect(linha('hp')).toMatchObject({ calculado: 60700, bonus: 7570, total: 68270 });
    expect(linha('hp').parcelas).toEqual([
      { tipo: 'equipamento', nome: 'Armadura', quantia: 1500, atributos: ['CON'] },
      { tipo: 'equipamento', nome: 'Anel', quantia: 6070, percentual: 10 },
    ]);
  });

  it('efeitos e bônus manuais somam juntos, cada um com a sua parcela', () => {
    const { linha } = visao([ef('estamina', 'fixo', 350)], [{ campo: 'estamina', valor: 100 }]);
    expect(linha('estamina')).toMatchObject({ calculado: 5340, bonus: 450, total: 5790 });
    expect(linha('estamina').parcelas.map((p) => [p.tipo, p.quantia])).toEqual([['equipamento', 350], ['manual', 100]]);
  });

  it('percentual de atributo muda os passivos dele (AGI +10% → velocidade)', () => {
    const { linha } = visao([ef('AGI', 'percentual', 10)]);
    expect(linha('velocidade')).toMatchObject({ calculado: 240, total: 240 }); // AGI 663: 6 centenas
    expect(visao([ef('AGI', 'percentual', 20)]).linha('velocidade').total).toBe(280); // AGI 724
  });

  it('redução física da classe Física respeita o teto de 60% com efeitos', () => {
    const { linha } = visao([ef('reducao_fisica', 'fixo', 70)]);
    expect(linha('reducao_fisica')).toMatchObject({ calculado: 25, bonus: 700, total: 600, cortadoEm: 600 });
  });

  it('efeitos de dano não entram na ficha', () => {
    const efeitos = [ef('dano', 'percentual', 25, 'Espada'), ef('dano', 'fixo', 1, 'Espada')];
    const { v } = visao(efeitos);
    // Só a ação extra da maestria vem de fora.
    expect(v.linhas.filter((l) => l.bonus !== 0).map((l) => l.campo)).toEqual(['acoes_turno']);
    expect(v.atributos.every((a) => a.parcelas.length === 0)).toBe(true);
    expect(efeitosDeDano(efeitos)).toHaveLength(2);
  });
});

describe('unidades de velocidade e reduções', () => {
  it('bônus manual vale na unidade da tela: 2 em redução física soma 2%', () => {
    const { linha } = visao([], [{ campo: 'reducao_fisica', valor: 2 }, { campo: 'velocidade', valor: 1.5 }]);
    expect(linha('reducao_fisica')).toMatchObject({ calculado: 25, bonus: 20, total: 45 });
    expect(linha('velocidade')).toMatchObject({ calculado: 240, bonus: 15, total: 255 });
  });

  it('formata dividindo por 10 e com o sufixo', async () => {
    const { formatarPassivo, percentualReducao } = await import('../calculo');
    expect(formatarPassivo('velocidade', 241)).toBe('24,1 m/s');
    expect(formatarPassivo('reducao_fisica', 159)).toBe('15,9%');
    expect(formatarPassivo('carga', 326)).toBe('326 kg');
    expect(formatarPassivo('hp', 60700)).toBe('60.700');
    expect(formatarPassivo('velocidade', null)).toBe('—');
    expect(percentualReducao(159)).toBe(15.9);
    expect(percentualReducao(800)).toBe(80);
  });
});

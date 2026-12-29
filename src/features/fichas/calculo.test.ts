import { describe, expect, it } from 'vitest';
import { formatarMultiplicador, montarVisaoCalculo, valorAtual, type BonusFicha, type FichaSistema } from './calculo';
import type { AtributoFicha } from './atributos';
import type { MaestriaEntrada } from './regras/tipos';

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

const maestriasTrafal: MaestriaEntrada[] = [
  { atributo: 'AGI', acoesExtras: 1 },
  { atributo: 'DES' },
  { atributo: 'CON' },
  { atributo: 'PER' },
  { atributo: 'INT' },
];

const sistemaTrafal = {
  personagem_id: 'p1',
  classe_tipo: 'fisico',
  nivel: 127,
  resets: 1,
  hp_base: 32000,
  estamina_base: 600,
  pm_base: 600,
  bases_codice: true,
  hp_atual: null,
  estamina_atual: null,
  pm_atual: null,
  bonus_sorte: 0,
  pontos_fisicos_reservados: 0,
  // Teto 430: acima do PM da Trafal.
  nivel_energetico: 1,
  categoria_energia: 'A',
  teto_pm: null,
  excedente_pm: null,
  pontos_refinamento: 0,
  polaridade: '',
  atualizado_em: '',
} as FichaSistema;

function bonusFake(campo: string, valor: number, nota = ''): BonusFicha {
  return {
    id: `${campo}-${valor}`,
    personagem_id: 'p1',
    campo,
    valor,
    nota,
    ordem: 0,
    criado_em: '',
  };
}

describe('montarVisaoCalculo', () => {
  it('reproduz os números da ficha da Trafal', () => {
    const v = montarVisaoCalculo({
      sistema: sistemaTrafal,
      atributos: trafal,
      bonus: [],
      maestrias: maestriasTrafal,
    });
    const linha = (campo: string) => v.linhas.find((l) => l.campo === campo)!;
    expect(v.passivos.poderTotal).toBe(2924);
    expect(linha('hp')).toMatchObject({ calculado: 60700, bonus: 0, total: 60700 });
    expect(linha('estamina')).toMatchObject({ calculado: 5340, bonus: 0, total: 5340 });
    expect(linha('pm')).toMatchObject({ calculado: 305, bonus: 0, total: 305 });
    expect(linha('carga')).toMatchObject({ calculado: 326, total: 326 });
    expect(linha('velocidade')).toMatchObject({ calculado: 240, total: 240 });
    expect(linha('reducao_fisica')).toMatchObject({ calculado: 25, total: 25 });
    expect(linha('reducao_magica')).toMatchObject({ calculado: 5, total: 5 });
    expect(linha('acoes_rapidas')).toMatchObject({ calculado: 3, total: 3 });
    // A ação extra da maestria vem de fora (F17.11).
    expect(linha('acoes_turno')).toMatchObject({ calculado: 2, bonus: 1, total: 3 });
  });

  it('mostra calculado, bônus e total (Estamina 5.340 + 350 = 5.690)', () => {
    const v = montarVisaoCalculo({
      sistema: sistemaTrafal,
      atributos: trafal,
      bonus: [bonusFake('estamina', 350, 'Anel do Vigor')],
      maestrias: maestriasTrafal,
    });
    const est = v.linhas.find((l) => l.campo === 'estamina')!;
    expect(est).toMatchObject({ calculado: 5340, bonus: 350, total: 5690 });
    expect(est.parcelas).toEqual([{ tipo: 'manual', nome: 'Anel do Vigor', quantia: 350 }]);
  });

  it('cada classe só tem teto na própria redução: 60% e 40%', () => {
    const reducoes = (classe_tipo: string) => {
      const v = montarVisaoCalculo({
        sistema: { ...sistemaTrafal, classe_tipo },
        atributos: trafal,
        bonus: [bonusFake('reducao_fisica', 90), bonusFake('reducao_magica', 90)], // na unidade da tela
        maestrias: [],
      });
      return ['reducao_fisica', 'reducao_magica'].map((c) => v.linhas.find((l) => l.campo === c)!)
        .map((l) => [l.total, l.cortadoEm]);
    };
    expect(reducoes('fisico')).toEqual([[600, 600], [905, null]]);
    expect(reducoes('magico')).toEqual([[925, null], [400, 400]]);
  });

  it('o PM para no teto; na Física, o bônus manual não entra no excedente', () => {
    const v = montarVisaoCalculo({
      sistema: { ...sistemaTrafal, nivel_energetico: 1, categoria_energia: 'C' }, // teto 300
      atributos: trafal,
      bonus: [bonusFake('pm', 500)],
      maestrias: [],
    });
    expect(v.linhas.find((l) => l.campo === 'pm')).toMatchObject({ calculado: 305, bonus: 500, total: 300, cortadoEm: 300 });
    expect(v.energia).toEqual({ teto: 300, excedente: 5, bonus: 0 });
  });

  it('o que o piso de 300 da classe Física passa do teto também vira bônus', () => {
    const v = montarVisaoCalculo({
      sistema: { ...sistemaTrafal, nivel_energetico: 0, categoria_energia: 'D' }, // teto 100
      atributos: trafal.map((a) => (a.codigo === 'INT' || a.codigo === 'VON' ? { ...a, valor: 40 } : a)),
      bonus: [],
      maestrias: [],
    });
    expect(v.linhas.find((l) => l.campo === 'pm')).toMatchObject({ calculado: 300, total: 100 });
    expect(v.energia).toEqual({ teto: 100, excedente: 200, bonus: 40 });
  });

  it('na Mágica, o excedente conta o PM inteiro, com os bônus', () => {
    const v = montarVisaoCalculo({
      // 600 + 305 + 4 × 126 = 1.409, mais 25 de bônus; teto 1.290.
      sistema: { ...sistemaTrafal, classe_tipo: 'magico', nivel_energetico: 2, categoria_energia: 'S' },
      atributos: trafal,
      bonus: [bonusFake('pm', 25)],
      maestrias: [],
    });
    expect(v.linhas.find((l) => l.campo === 'pm')).toMatchObject({ calculado: 1409, total: 1290 });
    expect(v.energia).toEqual({ teto: 1290, excedente: 144, bonus: 2 }); // 11,1% do teto
  });

  it('ações por turno sem dado da AGI fica sem total', () => {
    const semDado = trafal.map((a) => (a.codigo === 'AGI' ? { ...a, dado: '' } : a));
    const v = montarVisaoCalculo({
      sistema: sistemaTrafal,
      atributos: semDado,
      bonus: [bonusFake('acoes_turno', 1)],
      maestrias: [],
    });
    const acoes = v.linhas.find((l) => l.campo === 'acoes_turno')!;
    expect(acoes.calculado).toBeNull();
    expect(acoes.total).toBeNull();
  });
});

describe('exibição', () => {
  it('o valor atual acima do máximo aparece no máximo', () => {
    expect([valorAtual(null, 500), valorAtual(200, 500), valorAtual(900, 500), valorAtual(-30, 500)]).toEqual([500, 200, 500, -30]);
  });

  it('o multiplicador aparece inteiro', () => {
    expect([formatarMultiplicador(130), formatarMultiplicador(1300), formatarMultiplicador(null)]).toEqual(['×130', '×1.300', '—']);
  });
});

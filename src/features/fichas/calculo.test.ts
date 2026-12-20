import { describe, expect, it } from 'vitest';
import { montarVisaoCalculo, type BonusFicha, type FichaSistema } from './calculo';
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
  hp_base: 2200,
  estamina_base: 1480,
  hp_atual: null,
  estamina_atual: null,
  pm_atual: null,
  bonus_sorte: 0,
  pontos_fisicos_reservados: 0,
  nivel_energetico: 0,
  categoria_energia: 'D',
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
    expect(linha('estamina')).toMatchObject({ calculado: 8280, bonus: 0, total: 8280 });
    expect(linha('pm')).toMatchObject({ calculado: 305, bonus: 0, total: 305 });
    expect(linha('carga')).toMatchObject({ calculado: 326, total: 326 });
    expect(linha('velocidade')).toMatchObject({ calculado: 241, total: 241 });
    expect(linha('reducao_fisica')).toMatchObject({ calculado: 159, total: 159 });
    expect(linha('reducao_magica')).toMatchObject({ calculado: 61, total: 61 });
    expect(linha('acoes_rapidas')).toMatchObject({ calculado: 3, total: 3 });
    expect(linha('acoes_turno')).toMatchObject({ calculado: 3, total: 3 });
  });

  it('mostra calculado, bônus e total (Estamina 8.280 + 350 = 8.630)', () => {
    const v = montarVisaoCalculo({
      sistema: sistemaTrafal,
      atributos: trafal,
      bonus: [bonusFake('estamina', 350, 'Anel do Vigor')],
      maestrias: maestriasTrafal,
    });
    const est = v.linhas.find((l) => l.campo === 'estamina')!;
    expect(est).toMatchObject({ calculado: 8280, bonus: 350, total: 8630 });
    expect(est.bonusItens[0].nota).toBe('Anel do Vigor');
  });

  it('teto de 80% vale para as reduções', () => {
    const v = montarVisaoCalculo({
      sistema: sistemaTrafal,
      atributos: trafal,
      bonus: [bonusFake('reducao_fisica', 70)], // 70% na unidade da tela
      maestrias: maestriasTrafal,
    });
    const red = v.linhas.find((l) => l.campo === 'reducao_fisica')!;
    expect(red.total).toBe(800);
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

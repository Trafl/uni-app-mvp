import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ConteudoCalculos } from './Calculos';
import { formatarBonus, montarVisaoCalculo, type BonusFicha, type EfeitoEquipamento, type FichaSistema } from './calculo';
import { fichaZerada, montarCola, type AmeacaCola, type FichaCola, type LinhaConta } from './cola';
import { textoOrigem } from './OrigensBonus';
import { CODIGOS_ATRIBUTO, FATOR_NIVEL, MULTIPLICADOR, type CodigoAtributo } from './regras/tabelas';
import type { MaestriaEntrada } from './regras/tipos';

type Opcoes = {
  sistema?: Partial<FichaSistema>;
  pontos?: Partial<Record<CodigoAtributo, number>>;
  dado?: string;
  bonus?: Partial<BonusFicha>[];
  efeitos?: EfeitoEquipamento[];
  maestrias?: MaestriaEntrada[];
  ameaca?: AmeacaCola;
};

function ficha({ sistema, pontos = {}, dado = 'D6', bonus = [], efeitos = [], maestrias = [], ameaca }: Opcoes): FichaCola {
  const completo = {
    classe_tipo: 'fisico',
    nivel: 1,
    resets: 0,
    hp_base: 1200,
    estamina_base: 600,
    pm_base: 600,
    bonus_sorte: 0,
    pontos_fisicos_reservados: 0,
    nivel_energetico: 0,
    categoria_energia: 'D',
    pontos_refinamento: 0,
    ...sistema,
  } as FichaSistema;
  const atributos = CODIGOS_ATRIBUTO.map((codigo) => ({
    codigo,
    valor: pontos[codigo] ?? 0,
    dado,
    principal: false,
    sacrificioPercentual: 0,
  }));
  const visao = montarVisaoCalculo({
    sistema: completo,
    atributos,
    bonus: bonus as BonusFicha[],
    maestrias,
    efeitos,
  });
  return { sistema: completo, atributos, maestrias, visao, ameaca };
}

function regra(dados: FichaCola | null, titulo: string) {
  return montarCola(dados)
    .flatMap((s) => s.regras)
    .find((r) => r.titulo === titulo)!;
}
// A linha como se lê, com cada pílula entre colchetes.
const lida = ({ inicio, campo, parcelas = [], fim }: LinhaConta) =>
  [inicio, ...parcelas.map((p) => `[${formatarBonus(campo ?? '', p.quantia)} ${textoOrigem(p)}]`), fim].filter(Boolean).join(' ');
const conta = (dados: FichaCola | null, titulo: string) => regra(dados, titulo).conta.map(lida);

// As duas fichas conferidas com o mestre (spec 5.11).
const trafal: Opcoes = {
  sistema: { nivel: 127, resets: 1, hp_base: 32000, nivel_energetico: 1, categoria_energia: 'A' },
  pontos: { FOR: 435, CON: 530, DES: 620, AGI: 603, INT: 124, VON: 181, PER: 374, CAR: 57 },
  maestrias: [{ atributo: 'AGI', acoesExtras: 1, nome: 'Passo leve' }, { atributo: 'AGI' }, { atributo: 'DES' }],
};
const luca: Opcoes = {
  sistema: {
    classe_tipo: 'magico', nivel: 113, resets: 1, hp_base: 11250, estamina_base: 300, nivel_energetico: 2, categoria_energia: 'S',
  },
  pontos: { FOR: 83, CON: 269, AGI: 586, INT: 795, VON: 366 },
};

describe('regras da cola', () => {
  it('diz cada regra com o número certo', () => {
    expect(regra(null, 'Vida máxima').regra).toContain(
      'Vida base + 200 (Físico) ou 75 (Mágico) por nível acima do 1º + 500 a cada 100 pontos fechados de CON + 1.000 por reset',
    );
    expect(regra(null, 'Estamina máxima').regra).toContain('Estamina base + 8 × os pontos de CON + 500 por reset');
    expect(regra(null, 'Teto e excedente').regra).toContain('+1% a cada 5% do teto, até +50%');
    expect(regra(null, 'Velocidade').regra).toBe('4 m/s a cada 100 pontos fechados de AGI.');
    expect(regra(null, 'Redução física').regra).toBe(
      '0,5% a cada 100 pontos fechados de CON. Teto de 60% na classe Física; a Mágica não tem teto próprio.',
    );
    expect(regra(null, 'Maestria').regra).toContain('custa 100, 200, 400 e 800 pontos');
    expect(regra(null, 'Resets').regra).toContain('150, 300, 450, 600, 750, 900 e 999, até 7 resets');
  });

  it('os limites da ameaça acompanham o fator extremo da mesa', () => {
    expect(regra(null, 'Nível de ameaça').regra).toContain(
      'até 58%, Inofensivo; até 85%, Fraco; até 132%, Equilibrado; até 193%, Perigoso; acima disso, Letal',
    );
    const mesa = ficha({ ameaca: { fator: 4, poderReferencia: null, faixa: null } });
    expect(regra(mesa, 'Nível de ameaça').regra).toContain('4 (padrão 3)');
    expect(regra(mesa, 'Nível de ameaça').regra).toContain('até 50%, Inofensivo');
  });
});

describe('Consulta de mesa', () => {
  it('fecha o exemplo de dano mágico do Códice (VON e INT D8, nível 2, 20% do PM)', () => {
    const comTudo = ((5 + 4) * MULTIPLICADOR.D8 * FATOR_NIVEL[2]) / 100;
    expect(comTudo).toBe(37440);
    expect((comTudo * 20) / 100).toBe(7488);
  });

  it('traz o Fator do Nível e a recuperação de PM com os valores do Códice', () => {
    const texto = renderToStaticMarkup(<ConteudoCalculos ficha={null} />).replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
    expect(texto).toContain('|0|800%|1|1.200%|2|1.600%|3|2.000%|4|2.400%|5|2.800%|');
    expect(texto).toContain('|D4|0,5%|D6|1%|D8|1,5%|D10|2%|D12|2,5%|D20|4%|D100|10%|');
    expect(texto).toContain('2,5% × nível energético');
    expect(texto).toContain('depois de 2 turnos');
    expect(texto).toContain('(cerca de 4 turnos) recupera 25% do PM total');
  });
});

describe('Nesta ficha', () => {
  it('fecha as contas da Trafal (Física)', () => {
    const f = ficha(trafal);
    expect(conta(f, 'Vida máxima')).toEqual([
      '32.000 de base + 200 × 126 níveis + 500 × 5 (CON 530) + 1.000 × 1 reset = 60.700',
    ]);
    expect(conta(f, 'Estamina máxima')).toEqual(['600 de base + 8 × 530 de CON + 500 × 1 reset = 5.340']);
    expect(conta(f, 'PM máximo')).toEqual(['INT 124 + VON 181 = 305']);
    expect(conta(f, 'Carga')).toEqual(['0,75 kg × 435 de FOR = 326 kg']);
    expect(conta(f, 'Redução mágica')).toEqual(['0,5% × 1 (média de INT 124 e VON 181: 152,5) = 0,5%']);
    expect(conta(f, 'Ações rápidas')).toEqual(['1 × 3 (DES 620) = 3']);
    expect(conta(f, 'Ações por turno')).toEqual(['2 (AGI D6) [+1 de Passo leve] = 3']);
    expect(conta(f, 'Bônus efetivo')).toContain('AGI 603, D6: ×200, +2');
    expect(conta(f, 'Bônus efetivo')).toContain('FOR 435, D6: ×200, sem maestria, o +2 não vale');
    expect(conta(f, 'Poder total')).toEqual(['435 + 530 + 620 + 603 + 124 + 181 + 374 + 57 = 2.924']);
    expect(conta(f, 'Maestria')).toEqual(['Por atributo: DES 1, AGI 2']);
    expect(conta(f, 'Resets')).toEqual(['1 reset; o próximo vem no nível 300']);
  });

  it('fecha as contas do Luca (Mágica), com o corte no teto e o excedente', () => {
    const f = ficha(luca);
    expect(conta(f, 'Vida máxima')).toEqual([
      '11.250 de base + 75 × 112 níveis + 500 × 2 (CON 269) + 1.000 × 1 reset = 21.650',
    ]);
    expect(conta(f, 'PM máximo')).toEqual([
      '600 de base + INT 795 + VON 366 + 4 × 112 níveis = 2.209, acima do teto: vale 1.290',
    ]);
    expect(conta(f, 'Teto e excedente')).toEqual([
      'Nível 2, categoria S: teto de 1.290',
      'Passam 919, 71% do teto: +14% na ação de energia',
    ]);
  });

  it('mostra o piso da classe Física e o máximo de ações rápidas', () => {
    const f = ficha({ pontos: { INT: 50, VON: 40, DES: 1400 }, sistema: { nivel_energetico: 2 } });
    expect(conta(f, 'PM máximo')).toEqual(['INT 50 + VON 40 = 90; vale o mínimo, 300']);
    expect(conta(f, 'Ações rápidas')).toEqual(['DES 1.400 daria 7; vale o máximo, 5']);
  });

  it('junta equipamento e bônus manual, com a origem, e avisa da CON sem a marca', () => {
    const f = ficha({
      ...trafal,
      efeitos: [
        { alvo: 'CON', tipo: 'fixo', valor: 300, origem: 'Anel' },
        { alvo: 'velocidade', tipo: 'fixo', valor: 1.5, origem: 'Botas' },
      ],
      bonus: [{ campo: 'estamina', valor: 350, nota: 'Anel do Vigor' }, { campo: 'hp', valor: -100, nota: '' }],
    });
    expect(conta(f, 'Vida máxima')).toEqual([
      '32.000 de base + 200 × 126 níveis + 500 × 5 (CON 530) + 1.000 × 1 reset = 60.700 [−100 de bônus manual] = 60.600',
      'A CON do atributo é 830, e só 530 entram aqui: o resto vem de efeito sem a marca.',
    ]);
    expect(conta(f, 'Estamina máxima')[0]).toBe(
      '600 de base + 8 × 530 de CON + 500 × 1 reset = 5.340 [+350 de Anel do Vigor] = 5.690',
    );
    expect(conta(f, 'Redução física')).toEqual(['0,5% × 5 (CON 530) = 2,5% [+1,5% pela CON de Anel] = 4,0%']);
    expect(conta(f, 'Equipamento ativo')).toEqual(['CON: 530 [+300 de Anel] = 830', 'Velocidade: [+1,5 m/s de Botas]']);
    const html = renderToStaticMarkup(<ConteudoCalculos ficha={f} />);
    expect(html).toContain('De onde vem o bônus de Estamina máxima');
    expect(html.match(/class="parcela(?: |")/g)!.length).toBeGreaterThan(6);
    expect(conta(f, 'Bônus manual')).toEqual(['HP máximo: [−100 de bônus manual]', 'Estamina máxima: [+350 de Anel do Vigor]']);
  });

  it('compara a ameaça com o PC de referência', () => {
    const com = (ameaca: AmeacaCola) => conta(ficha({ ...trafal, ameaca }), 'Nível de ameaça');
    expect(com({ fator: 3, poderReferencia: 1500, faixa: 'Letal' })).toEqual([
      '2.924 contra 1.500 do PC de referência: 195%, Letal',
    ]);
    expect(com({ fator: 3, poderReferencia: null, faixa: null })).toEqual(['Nenhuma Referência de ameaça escolhida.']);
  });

  it('numa ficha nova, ainda zerada, mostra só a regra', () => {
    const nova = ficha({ dado: '' });
    expect(fichaZerada(nova)).toBe(true);
    expect(montarCola(nova).flatMap((s) => s.regras).every((r) => r.conta.length === 0)).toBe(true);
    expect(renderToStaticMarkup(<ConteudoCalculos ficha={nova} />)).not.toContain('Nesta ficha');
    expect(fichaZerada(ficha({ dado: '', sistema: { nivel: 2 } }))).toBe(false);
    expect(renderToStaticMarkup(<ConteudoCalculos ficha={ficha(trafal)} />)).toContain('Nesta ficha');
  });
});

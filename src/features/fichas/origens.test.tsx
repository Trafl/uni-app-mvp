import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { formatarBonus, montarVisaoCalculo, type BonusFicha, type EfeitoEquipamento, type FichaSistema } from './calculo';
import { OrigensBonus, textoOrigem, TotalAtributo } from './OrigensBonus';
import type { CampoBonus } from './regras/bonus';
import { ATRIBUTOS_DO_CAMPO, somarParcelas, type ParcelaOrigem } from './regras/origens';
import { ACOES_POR_TURNO_DADO, CODIGOS_ATRIBUTO, type CodigoAtributo } from './regras/tabelas';
import type { MaestriaEntrada } from './regras/tipos';
import { TabelaPassivos } from './TabelaPassivos';

// F17.11: a base mais as parcelas dá o total, e cada parcela diz de onde veio.
// A ficha é a do modelo (design/modelos/ficha-origens.html).
const PONTOS: Record<CodigoAtributo, number> = {
  FOR: 435, CON: 530, DES: 620, AGI: 603, INT: 124, VON: 181, PER: 374, CAR: 57,
};

type Entrada = {
  sistema?: Partial<FichaSistema>;
  efeitos?: EfeitoEquipamento[];
  bonus?: { campo: CampoBonus; valor: number; nota?: string }[];
  maestrias?: MaestriaEntrada[];
  dadoAgi?: string;
};

function ficha({ sistema, efeitos = [], bonus = [], maestrias = [], dadoAgi = 'D6' }: Entrada) {
  const visao = montarVisaoCalculo({
    sistema: {
      classe_tipo: 'fisico', nivel: 127, resets: 1, hp_base: 32000, estamina_base: 600, pm_base: 600,
      nivel_energetico: 5, categoria_energia: 'S', ...sistema,
    } as FichaSistema,
    atributos: CODIGOS_ATRIBUTO.map((codigo) => ({
      codigo, valor: PONTOS[codigo], dado: codigo === 'AGI' ? dadoAgi : 'D6', principal: false, sacrificioPercentual: 0,
    })),
    bonus: bonus.map((b) => ({ nota: '', ...b })) as BonusFicha[],
    maestrias,
    efeitos,
  });
  return {
    visao,
    linha: (campo: CampoBonus) => visao.linhas.find((l) => l.campo === campo)!,
    atributo: (codigo: CodigoAtributo) => visao.atributos.find((a) => a.codigo === codigo)!,
  };
}

const ef = (
  origem: string | null, alvo: EfeitoEquipamento['alvo'], valor: number, extra: Partial<EfeitoEquipamento> = {},
): EfeitoEquipamento => ({ origem, alvo, valor, tipo: 'fixo', ...extra });
const pct = { tipo: 'percentual' as const };
const textos = (parcelas: readonly ParcelaOrigem[], campo?: CampoBonus) =>
  parcelas.map((p) => `${formatarBonus(campo ?? '', p.quantia)} ${textoOrigem(p)}`);

// Tudo ligado, como no modelo (sem o familiar, que é da F17.10).
const EFEITOS = [
  ef('Espada longa', 'FOR', 70),
  ef('Cinto do touro', 'FOR', 5, pct),
  ef('Anel do Vigor', 'CON', 15, { ...pct, contaRecursos: true }),
  ef('Armadura pesada', 'AGI', -30),
  ef('Armadura pesada', 'reducao_fisica', 2),
  ef('Mochila reforçada', 'carga', 50),
];
const MODELO: Entrada = {
  efeitos: EFEITOS,
  maestrias: [{ atributo: 'AGI', acoesExtras: 1, nome: 'Passo leve' }, { atributo: 'DES', acoesExtras: 3, nome: 'Outra' }],
  bonus: [{ campo: 'hp', valor: 1000, nota: 'Bênção do templo' }, { campo: 'carga', valor: 25, nota: 'Raça' }],
};

describe('a base mais as parcelas dá o total', () => {
  // Efeitos em todos os alvos, com sinal, porcentagem, item escondido e marca.
  const TUDO: Entrada = {
    efeitos: [
      ...CODIGOS_ATRIBUTO.flatMap((c, i) => [
        ef('Manto', c, 130 + i * 37, { contaRecursos: c === 'CON' }),
        ef('Elmo', c, -7.5, pct),
        ef(null, c, 20 + i),
      ]),
      ...(Object.keys(ATRIBUTOS_DO_CAMPO) as CampoBonus[]).flatMap((c) => [ef('Manto', c, 2), ef('Elmo', c, 50, pct), ef(null, c, -1)]),
    ],
    bonus: (Object.keys(ATRIBUTOS_DO_CAMPO) as CampoBonus[]).map((campo) => ({ campo, valor: 3 })),
    maestrias: MODELO.maestrias,
  };
  const casos: [string, Entrada][] = [
    ['sem nada', {}],
    ['modelo', MODELO],
    ['tudo, Física', TUDO],
    ['tudo, Mágica', { ...TUDO, sistema: { classe_tipo: 'magico', pm_base: 600 } }],
    ['tudo, no teto', { ...TUDO, sistema: { nivel_energetico: 0, categoria_energia: 'D' } }],
  ];

  it.each(casos)('%s: em cada atributo, recurso e passivo', (_nome, entrada) => {
    const { visao } = ficha(entrada);
    expect(visao.atributos).toHaveLength(8);
    for (const a of visao.atributos) {
      expect(a.base, a.codigo).toBe(PONTOS[a.codigo]);
      expect(a.base + somarParcelas(a.parcelas), a.codigo).toBe(a.total);
    }
    expect(visao.linhas).toHaveLength(9);
    for (const l of visao.linhas) {
      const soma = l.calculado! + somarParcelas(l.parcelas);
      expect(l.bonus, l.campo).toBe(somarParcelas(l.parcelas));
      if (l.cortadoEm === null) expect(soma, l.campo).toBe(l.total);
      else expect(soma, l.campo).toBeGreaterThan(l.total!);
    }
  });

  it('o calculado não muda com o que vem de fora', () => {
    const calculados = (e: Entrada) => ficha(e).visao.linhas.map((l) => l.calculado);
    expect(calculados(TUDO)).toEqual(calculados({}));
    expect(ficha({}).linha('hp').calculado).toBe(60700);
    expect(ficha({}).linha('acoes_turno').calculado).toBe(ACOES_POR_TURNO_DADO.D6);
  });

  it('a porcentagem das ações por turno continua sobre o dado mais as maestrias', () => {
    const { linha } = ficha({
      efeitos: [ef('Botas', 'acoes_turno', 50, pct)],
      maestrias: [{ atributo: 'AGI', acoesExtras: 2, nome: 'Passo leve' }],
    });
    expect(linha('acoes_turno')).toMatchObject({ calculado: 2, bonus: 4, total: 6 });
  });

  it('AGI sem dado: sem calculado, sem total e sem a parcela da maestria', () => {
    const acoes = ficha({ ...MODELO, dadoAgi: '' }).linha('acoes_turno');
    expect(acoes).toMatchObject({ calculado: null, total: null, parcelas: [] });
  });
});

describe('cada parcela diz de onde veio', () => {
  it('fecha com o modelo aprovado', () => {
    const { linha, atributo } = ficha(MODELO);
    expect(textos(atributo('FOR').parcelas)).toEqual(['+70 de Espada longa', '+22 (5%) de Cinto do touro']);
    expect(textos(atributo('AGI').parcelas)).toEqual(['−30 de Armadura pesada']);
    expect(atributo('PER').parcelas).toEqual([]);
    expect(textos(linha('hp').parcelas, 'hp')).toEqual(['+500 pela CON de Anel do Vigor', '+1.000 de Bênção do templo']);
    expect(textos(linha('estamina').parcelas, 'estamina')).toEqual(['+640 pela CON de Anel do Vigor']);
    expect(textos(linha('carga').parcelas, 'carga')).toEqual([
      '+69 kg pela FOR a mais', '+50 kg de Mochila reforçada', '+25 kg de Raça',
    ]);
    expect(textos(linha('velocidade').parcelas, 'velocidade')).toEqual(['−4,0 m/s pela AGI de Armadura pesada']);
    expect(textos(linha('reducao_fisica').parcelas, 'reducao_fisica')).toEqual([
      '+0,5% pela CON de Anel do Vigor', '+2,0% de Armadura pesada',
    ]);
    expect(textos(linha('acoes_turno').parcelas, 'acoes_turno')).toEqual(['+1 de Passo leve']);
    expect(linha('acoes_turno').parcelas[0].tipo).toBe('maestria');
    expect(linha('hp').parcelas.map((p) => p.tipo)).toEqual(['equipamento', 'manual']);
    expect(linha('carga').parcelas[0].tipo).toBe('atributo');
  });

  it('+300 de FOR aparece com o nome do item, e desequipar tira a parcela', () => {
    const equipado = ficha({ efeitos: [ef('Espada de Aço', 'FOR', 300)] });
    expect(textos(equipado.atributo('FOR').parcelas)).toEqual(['+300 de Espada de Aço']);
    expect(textos(equipado.linha('carga').parcelas, 'carga')).toEqual(['+225 kg pela FOR de Espada de Aço']);
    const sem = ficha({});
    expect(sem.atributo('FOR')).toMatchObject({ total: 435, parcelas: [] });
    expect(sem.visao.linhas.every((l) => l.parcelas.length === 0 && l.bonus === 0)).toBe(true);
  });

  it('a CON sem a marca não aparece na Vida nem na Estamina', () => {
    const { linha } = ficha({ efeitos: [ef('Anel', 'CON', 300)] });
    expect(linha('hp').parcelas).toEqual([]);
    expect(linha('estamina').parcelas).toEqual([]);
    expect(textos(linha('reducao_fisica').parcelas, 'reducao_fisica')).toEqual(['+1,5% pela CON de Anel']);
  });

  it('diz só o atributo que recebeu, e "a menos" quando várias origens tiram', () => {
    const um = ficha({ efeitos: [ef('Tiara', 'INT', 50)] }).linha('pm');
    expect(textos(um.parcelas, 'pm')).toEqual(['+50 pela INT de Tiara']);
    const dois = ficha({ efeitos: [ef('Tiara', 'INT', 50), ef('Tiara', 'VON', 20)] }).linha('pm');
    expect(textos(dois.parcelas, 'pm')).toEqual(['+70 pela INT e VON de Tiara']);
    const menos = ficha({ efeitos: [ef('Peso', 'FOR', -100), ef('Grilhão', 'FOR', -50)] }).linha('carga');
    expect(textos(menos.parcelas, 'carga')).toEqual(['−112 kg pela FOR a menos']);
  });

  it('bônus manual e maestria sem nome', () => {
    const { linha } = ficha({ bonus: [{ campo: 'pm', valor: 5, nota: '  ' }], maestrias: [{ atributo: 'AGI', acoesExtras: 1 }] });
    expect(textos(linha('pm').parcelas, 'pm')).toEqual(['+5 de bônus manual']);
    expect(textos(linha('acoes_turno').parcelas, 'acoes_turno')).toEqual(['+1 de maestria']);
  });

  it('o familiar já cabe na mesma pílula (F17.10)', () => {
    expect(textoOrigem({ tipo: 'familiar', nome: 'Brasa', quantia: 4 })).toBe('de Brasa');
  });
});

describe('quem não vê o item', () => {
  it('lê uma parcela só, com a soma e sem a porcentagem', () => {
    const { atributo, linha } = ficha({
      efeitos: [ef(null, 'FOR', 70), ef('Cinto', 'FOR', 15), ef(null, 'FOR', 5, pct), ef(null, 'hp', 10, pct)],
    });
    expect(textos(atributo('FOR').parcelas)).toEqual(['+92 de equipamento', '+15 de Cinto']);
    expect(textos(linha('hp').parcelas, 'hp')).toEqual(['+6.070 de equipamento']);
  });

  it('vale também para o que vem pelo atributo', () => {
    const { linha } = ficha({ efeitos: [ef(null, 'FOR', 100), ef(null, 'FOR', 65)] });
    expect(textos(linha('carga').parcelas, 'carga')).toEqual(['+124 kg pela FOR de equipamento']);
  });

  it('itens escondidos que se anulam não deixam pílula', () => {
    expect(ficha({ efeitos: [ef(null, 'FOR', 50), ef(null, 'FOR', -50)] }).atributo('FOR').parcelas).toEqual([]);
  });
});

describe('na tela', () => {
  const lido = (html: string) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');

  it('a pílula tem o ícone com nome, o sinal e a origem; a negativa perde o ouro', () => {
    const { atributo } = ficha(MODELO);
    const mais = renderToStaticMarkup(<OrigensBonus de="FOR" parcelas={atributo('FOR').parcelas} />);
    expect(mais).toContain('aria-label="Equipamento"');
    expect(mais).toContain('De onde vem o bônus de FOR');
    expect(lido(mais)).toContain('+70 de Espada longa');
    expect(mais).not.toContain('parcela--menos');
    const menos = renderToStaticMarkup(<OrigensBonus de="AGI" parcelas={atributo('AGI').parcelas} />);
    expect(menos).toContain('parcela--menos');
    expect(lido(menos)).toContain('−30 de Armadura pesada');
  });

  it('o atributo sem nada a mais não ganha a linha Total', () => {
    const { atributo } = ficha(MODELO);
    expect(renderToStaticMarkup(<TotalAtributo atributo={atributo('PER')} />)).toBe('');
    expect(lido(renderToStaticMarkup(<TotalAtributo atributo={atributo('FOR')} />))).toContain('Total| |527|');
  });

  it('a tabela mostra calculado, bônus, total e a origem embaixo', () => {
    const html = renderToStaticMarkup(<TabelaPassivos visao={ficha(MODELO).visao} />);
    expect(lido(html)).toContain('|HP máximo|60.700|+1.500|62.200|');
    expect(html.match(/linha-origens/g)).toHaveLength(6);
  });
});

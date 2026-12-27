import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { montarVisaoCalculo, type BonusFicha, type EfeitoEquipamento, type FichaSistema } from './calculo';
import { montarCola } from './cola';
import { DivisaoLeitura, DivisaoStatus } from './DivisaoStatus';
import {
  faixasAfinidade,
  fraseDivisao,
  maximosProprios,
  passaRecursos,
  TODOS_ALVOS,
  type Divisao,
  type SentidoDivisao,
} from './divisaoVinculo';
import type { Familiar } from './familiares';
import { ganhosDoFamiliar, OqueVinculoDa } from './OqueVinculoDa';
import { textoOrigem } from './OrigensBonus';
import type { CampoBonus } from './regras/bonus';
import { bonusAfinidade, type AlvoDivisao, type Recebido } from './regras/divisao';
import { somarParcelas, type ParcelaOrigem } from './regras/origens';
import { CODIGOS_ATRIBUTO, type CodigoAtributo } from './regras/tabelas';

vi.mock('../../shared/supabase', () => ({ supabase: {} }));

// F17.10: divisão de status e bônus de afinidade.
const PONTOS: Record<CodigoAtributo, number> = {
  FOR: 435, CON: 530, DES: 620, AGI: 603, INT: 124, VON: 181, PER: 374, CAR: 57,
};
const de = (deId: string | null, alvo: AlvoDivisao, quantia: number): Recebido => ({
  alvo, quantia, deId, nome: deId && deId[0].toUpperCase() + deId.slice(1),
});
const todos = (deId: string | null, quantia: number) => CODIGOS_ATRIBUTO.map((c) => de(deId, c, quantia));

type Entrada = { recebidos?: Recebido[]; efeitos?: EfeitoEquipamento[]; sistema?: Partial<FichaSistema>; bonus?: BonusFicha[] };
function dados({ recebidos = [], efeitos = [], sistema, bonus = [] }: Entrada) {
  return {
    sistema: {
      classe_tipo: 'fisico', nivel: 127, resets: 1, hp_base: 32000, estamina_base: 600, pm_base: 600,
      nivel_energetico: 5, categoria_energia: 'S', pontos_refinamento: 0, bonus_sorte: 0, pontos_fisicos_reservados: 0,
      ...sistema,
    } as FichaSistema,
    atributos: CODIGOS_ATRIBUTO.map((codigo) => ({
      codigo, valor: PONTOS[codigo], dado: 'D20', principal: false, sacrificioPercentual: 0,
    })),
    bonus,
    maestrias: [],
    efeitos,
    recebidos,
  };
}
function ficha(entrada: Entrada) {
  const visao = montarVisaoCalculo(dados(entrada));
  return {
    visao,
    linha: (campo: CampoBonus) => visao.linhas.find((l) => l.campo === campo)!,
    atributo: (codigo: CodigoAtributo) => visao.atributos.find((a) => a.codigo === codigo)!,
  };
}
const textos = (parcelas: readonly ParcelaOrigem[]) => parcelas.map((p) => `${p.quantia} ${textoOrigem(p)}`);

describe('a conta com o que vem de familiar', () => {
  const EFEITOS: EfeitoEquipamento[] = [
    { origem: 'Anel', alvo: 'CON', tipo: 'percentual', valor: 15, contaRecursos: true },
    { origem: 'Manto', alvo: 'VON', tipo: 'fixo', valor: 40 },
    { origem: 'Manto', alvo: 'hp', tipo: 'percentual', valor: 10 },
  ];
  const DOIS = [...todos('brasa', 87), ...todos('olmo', 33), ...todos(null, 5), de('brasa', 'hp', 2000), de('olmo', 'pm', 60)];
  const casos: [string, Entrada][] = [
    ['um vínculo', { recebidos: todos('brasa', 87) }],
    ['dois vínculos e um sem nome', { recebidos: DOIS }],
    ['com equipamento e bônus', { recebidos: DOIS, efeitos: EFEITOS, bonus: [{ campo: 'hp', valor: 100, nota: '' } as BonusFicha] }],
    ['Mágica', { recebidos: DOIS, efeitos: EFEITOS, sistema: { classe_tipo: 'magico' } }],
    ['no teto de PM', { recebidos: DOIS, sistema: { nivel_energetico: 0, categoria_energia: 'D' } }],
  ];

  it.each(casos)('%s: calculado mais parcelas dá o total', (_nome, entrada) => {
    const { visao } = ficha(entrada);
    for (const a of visao.atributos) expect(a.base + somarParcelas(a.parcelas), a.codigo).toBe(a.total);
    for (const l of visao.linhas) {
      const soma = l.calculado! + somarParcelas(l.parcelas);
      if (l.cortadoEm === null) expect(soma, l.campo).toBe(l.total);
      else expect(soma, l.campo).toBeGreaterThan(l.total!);
    }
  });

  it('cada atributo leva o nome de quem deu', () => {
    const { atributo } = ficha({ recebidos: [de('brasa', 'FOR', 87), de('olmo', 'FOR', 33), de(null, 'FOR', 5)] });
    expect(atributo('FOR').total).toBe(560);
    expect(textos(atributo('FOR').parcelas)).toEqual(['87 de Brasa', '33 de Olmo', '5 de familiar']);
    expect(atributo('DES').parcelas).toEqual([]);
  });

  it('a CON recebida não muda Vida nem Estamina', () => {
    const sem = ficha({});
    const com = ficha({ recebidos: [de('brasa', 'CON', 500)] });
    expect(com.linha('hp')).toEqual(sem.linha('hp'));
    expect(com.linha('estamina')).toEqual(sem.linha('estamina'));
    expect(com.atributo('CON').total).toBe(1030);
    // Os outros passivos de CON contam.
    expect(com.linha('reducao_fisica').total).toBeGreaterThan(sem.linha('reducao_fisica').total!);
  });

  it('a Vida recebida soma no máximo, e Estamina e PM ficam como estavam', () => {
    const sem = ficha({});
    const com = ficha({ recebidos: [de('brasa', 'hp', 2000)] });
    expect(com.linha('hp').total).toBe(sem.linha('hp').total! + 2000);
    expect(textos(com.linha('hp').parcelas)).toEqual(['2000 de Brasa']);
    expect(com.linha('estamina')).toEqual(sem.linha('estamina'));
    expect(com.linha('pm')).toEqual(sem.linha('pm'));
  });

  it('no PM, a INT e a VON de cada familiar têm parcela própria', () => {
    const { linha } = ficha({ recebidos: [de('brasa', 'INT', 20), de('brasa', 'VON', 10), de('olmo', 'VON', 7)] });
    expect(linha('pm').total).toBe(342);
    expect(linha('pm').parcelas.map((p) => [p.nome, p.quantia, p.atributos])).toEqual([
      ['Brasa', 30, ['INT', 'VON']],
      ['Olmo', 7, ['VON']],
    ]);
  });

  it('o máximo próprio não leva o que foi recebido: nada é repassado', () => {
    expect(maximosProprios(dados({ recebidos: DOIS }))).toEqual(maximosProprios(dados({})));
    expect(maximosProprios(dados({}))).toEqual({ hp: 60700, estamina: 5340, pm: 305 });
  });
});

describe('bônus de afinidade', () => {
  it('segue a tabela em todas as faixas', () => {
    expect(Array.from({ length: 10 }, (_, i) => bonusAfinidade(i + 1))).toEqual([
      null,
      ...[1, 1, 2, 2, 3, 3, 4, 4, 5].map((d) => ({ dano: 1.5 * d, multiplicador: 2 * d })),
    ]);
    expect(faixasAfinidade().map((f) => f.rotulo)).toEqual(['1', '2 e 3', '4 e 5', '6 e 7', '8 e 9', '10']);
  });
});

const divisao = (extra: Partial<Divisao> = {}): Divisao => ({
  ligada: true, porcentagem: 20, sentido: 'da', alvos: [...CODIGOS_ATRIBUTO], ...extra,
});
const brasa = (extra: Partial<Familiar> = {}): Familiar => ({
  id: 'brasa', nome: 'Brasa', tipo: 'NPC', ativo: true, afinidade: 8, nota: null, divisao: divisao(), ...extra,
});

describe('a divisão em palavras', () => {
  it('diz quem recebe, de quem e o quê', () => {
    const frase = (extra: Partial<Divisao>) => fraseDivisao('Brasa', 'Trafal', divisao(extra));
    expect(frase({ sentido: 'recebe' })).toBe('Brasa recebe de Trafal 20% dos atributos base. Quem cede não perde nada.');
    expect(frase({ alvos: ['FOR', 'DES', 'hp'] })).toBe(
      'Trafal recebe de Brasa 20% de FOR e DES (valor base) e do máximo de Vida. Quem cede não perde nada.',
    );
    expect(frase({ sentido: 'dois', alvos: ['hp', 'pm'] })).toBe(
      'Brasa e Trafal recebem um do outro 20% do máximo de Vida e PM. Quem cede não perde nada.',
    );
    expect(frase({ porcentagem: 0 })).toBe('Com 0%, este vínculo ainda não divide nada.');
    expect(passaRecursos(divisao({ porcentagem: 0, alvos: ['hp'] }), 'familiar')).toBe(false);
    expect(frase({ alvos: [] })).toBe('Nada marcado: este vínculo ainda não divide nada.');
  });

  it.each<[SentidoDivisao, boolean, boolean]>([['recebe', false, true], ['da', true, false], ['dois', true, true]])(
    'sentido %s: de quem é preciso o máximo',
    (sentido, familiar, dono) => {
      const d = divisao({ sentido, alvos: ['hp'] });
      expect([passaRecursos(d, 'familiar'), passaRecursos(d, 'dono')]).toEqual([familiar, dono]);
      expect(passaRecursos({ ...d, ligada: false }, 'familiar')).toBe(false);
      expect(passaRecursos({ ...d, alvos: ['FOR'] }, 'dono')).toBe(false);
    },
  );
});

describe('telas', () => {
  const lados = { familiar: { id: 'brasa', nome: 'Brasa' }, dono: { id: 'trafal', nome: 'Trafal' } };
  const texto = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

  it('desligada, só a chave; ligada, atributos marcados e recursos não', () => {
    const tela = (d: Divisao) => renderToStaticMarkup(<DivisaoStatus {...lados} divisao={d} onMudou={() => {}} />);
    expect(tela(divisao({ ligada: false }))).not.toContain('O que divide');
    const ligada = tela(divisao());
    expect(ligada.match(/aria-pressed="true"/g)).toHaveLength(8);
    expect(ligada.match(/aria-pressed="false"/g)).toHaveLength(3);
    expect(TODOS_ALVOS).toHaveLength(11);
    // Em 0, no começo, o campo não reclama.
    const comeco = tela(divisao({ porcentagem: 0 }));
    expect(comeco).toContain('value="0"');
    expect(comeco).not.toContain('role="alert"');
  });

  it('o jogador lê só a frase, e nada com a divisão desligada', () => {
    const tela = (d: Divisao) => renderToStaticMarkup(<DivisaoLeitura familiar="Brasa" dono="Trafal" divisao={d} />);
    expect(texto(tela(divisao()))).toContain('Quem cede não perde nada. Só o mestre muda a divisão.');
    expect(tela(divisao({ ligada: false }))).toBe('');
  });

  it('o cartão mostra só o que veio daquele familiar', () => {
    const { visao } = ficha({ recebidos: [de('brasa', 'FOR', 87), de('brasa', 'INT', 9), de('brasa', 'hp', 2000), de('olmo', 'FOR', 33)] });
    expect(ganhosDoFamiliar(visao, 'brasa')).toEqual([
      { rotulo: 'FOR', quantia: 87 },
      { rotulo: 'INT', quantia: 9 },
      { rotulo: 'Vida máx.', quantia: 2000 },
      { rotulo: 'PM máx.', quantia: 9 },
    ]);
    const cartao = texto(renderToStaticMarkup(<OqueVinculoDa familiar={brasa()} dono="Trafal" visao={visao} />));
    expect(cartao).toContain('+6% de dano em habilidades conjuntas');
    expect(cartao).toContain('Trafal recebe de Brasa:');
  });
});

describe('seção Familiares da cola', () => {
  const conta = (titulo: string, familiares: Familiar[], recebidos: Recebido[] = []) =>
    montarCola({ ...dados({}), visao: ficha({ recebidos }).visao, nome: 'Trafal', vinculos: { familiares, ligadoA: null } })
      .flatMap((s) => s.regras)
      .find((r) => r.titulo === titulo)!.conta;

  it('mostra a divisão e as parcelas de cada vínculo', () => {
    const linhas = conta('Divisão de status', [brasa(), brasa({ id: 'olmo', nome: 'Olmo', divisao: divisao({ ligada: false }) })], [
      de('brasa', 'FOR', 87), de('brasa', 'hp', 2000),
    ]);
    expect(linhas.map((l) => [l.inicio, ...textos(l.parcelas ?? []), l.fim ?? ''])).toEqual([
      ['Trafal recebe de Brasa 20% dos atributos base. Quem cede não perde nada.', ''],
      ['Trafal e Olmo não dividem status.', ''],
      ['FOR: 435', '87 de Brasa', '= 522'],
      ['HP máximo:', '2000 de Brasa', ''],
    ]);
    expect(conta('Divisão de status', [])[0].inicio).toBe('Nenhum vínculo nesta ficha.');
  });

  it('o multiplicador já com o bônus, meio para cima', () => {
    const [linha] = conta('Bônus de afinidade', [brasa()]);
    expect(linha.inicio).toContain('Com Brasa, afinidade 8: +6% na habilidade conjunta e +8% nos multiplicadores');
    expect(linha.inicio).toContain('FOR ×702, CON ×702');
    expect(conta('Bônus de afinidade', [brasa({ afinidade: 1 })])[0].inicio).toBe('Com Brasa, afinidade 1: ainda sem bônus.');
    expect(conta('Bônus de afinidade', [brasa({ afinidade: null })])).toEqual([]);
  });

  it('o equipamento e a CON recebida não se misturam', () => {
    const f = { ...dados({}), visao: ficha({ recebidos: [de('brasa', 'CON', 50)] }).visao };
    const regras = montarCola(f).flatMap((s) => s.regras);
    const linhas = (t: string) => regras.find((r) => r.titulo === t)!.conta.map((l) => l.inicio);
    expect(linhas('Equipamento ativo')).toEqual(['Nenhum equipamento ativo muda esta ficha.']);
    expect(linhas('Vida máxima')[1]).toBe('A CON do atributo é 580, e só 530 entram aqui: o resto vem de familiar.');
  });
});

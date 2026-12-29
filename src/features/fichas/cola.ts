import { formatarDecimal, formatarInteiro, formatarMultiplicador, formatarPassivo, type VisaoCalculo } from './calculo';
import type { FichaSistema } from './calculo';
import { fraseDivisao, formatarPorcento } from './divisaoVinculo';
import { FAIXAS_AMEACA, FATOR_EXTREMO_PADRAO, LIMITES_AMEACA } from './faixaAmeaca';
import type { Familiar, VinculosDaFicha } from './familiares';
import { centenas } from './regras/aritmetica';
import { type CampoBonus } from './regras/bonus';
import { bonusAfinidade } from './regras/divisao';
import { somarParcelas, type ParcelaOrigem, type TipoOrigem } from './regras/origens';
import { contarPorAtributo } from './regras/maestrias';
import {
  ACOES_POR_TURNO_DADO,
  ACOES_RAPIDAS_A_CADA,
  ACOES_RAPIDAS_MAX,
  AFINIDADE_A_CADA,
  AFINIDADE_DANO,
  AFINIDADE_MAX,
  AFINIDADE_MULTIPLICADOR,
  BASES_FICHA_NOVA,
  BONUS_EFETIVO,
  BONUS_SORTE_MAX,
  CARGA_POR_PONTO,
  CATEGORIAS_ENERGIA,
  CENTENA,
  CODIGOS_ATRIBUTO,
  CUSTO_PROXIMO_NIVEL,
  DADOS,
  DIVISAO_MAX,
  ESTAMINA_POR_CON,
  ESTAMINA_POR_RESET,
  EXCEDENTE_BONUS_MAX,
  EXCEDENTE_BONUS_POR_DEGRAU,
  EXCEDENTE_DEGRAU_PERCENTUAL,
  HP_CON_POR_DEGRAU,
  HP_POR_NIVEL,
  HP_POR_RESET,
  MAESTRIAS_POR_ATRIBUTO_MAX,
  MULTIPLICADOR,
  NIVEIS_RESET,
  NIVEL_MAESTRIA_MAX,
  PISO_PM_FISICO,
  PM_BASE_NOVA,
  PM_POR_NIVEL_MAGICO,
  REDUCAO_POR_100,
  TETO_PM,
  TETO_REDUCAO,
  VELOCIDADE_POR_100,
  comoDado,
  type CodigoAtributo,
  type Dado,
} from './regras/tabelas';
import type { AtributoEntrada, MaestriaEntrada } from './regras/tipos';

// Texto da gaveta "Cálculos" (F17.7): cada regra numa frase e a conta da ficha
// aberta. Todo número vem de regras/tabelas.ts: não escreva número de regra aqui.

export type AmeacaCola = {
  fator: number | null;
  // Nulo sem PC de referência escolhido.
  poderReferencia: number | null;
  faixa: string | null;
};

export type FichaCola = {
  sistema: FichaSistema;
  atributos: readonly AtributoEntrada[];
  maestrias: readonly MaestriaEntrada[];
  visao: VisaoCalculo;
  ameaca?: AmeacaCola;
  /** O nome da ficha e os vínculos dela, para a seção Familiares (F17.10). */
  nome?: string;
  vinculos?: VinculosDaFicha;
};

// Uma linha de "Nesta ficha": o que a ficha dá sozinha, as pílulas do que veio
// de fora (F17.11) e o total.
export type LinhaConta = {
  inicio: string;
  // Do que são as parcelas, para o leitor de tela.
  de?: string;
  // Campo de passivo; sem ele, as parcelas são pontos de atributo.
  campo?: CampoBonus;
  parcelas?: ParcelaOrigem[];
  fim?: string;
};
export type RegraCola = { titulo: string; regra: string; conta: LinhaConta[] };
export type SecaoCola = { id: string; titulo: string; regras: RegraCola[] };

const n = formatarInteiro;
const decimo = (valor: number) => (valor / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const plural = (quantia: number, um: string, varios: string) => `${n(quantia)} ${quantia === 1 ? um : varios}`;
const porDado = (texto: (dado: Dado) => string) => DADOS.map((dado) => `${dado}: ${texto(dado)}`).join('; ');
const enumerar = (itens: readonly string[]) =>
  itens.length < 2 ? itens.join('') : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;

/** Ficha recém-criada, sem nada preenchido: a cola mostra só as regras. */
export function fichaZerada({ sistema, atributos, visao }: FichaCola): boolean {
  return (
    sistema.nivel <= 1 &&
    sistema.resets === 0 &&
    atributos.every((a) => a.valor === 0 && a.dado.trim() === '') &&
    visao.linhas.every((l) => l.parcelas.length === 0) &&
    visao.atributos.every((a) => a.parcelas.length === 0)
  );
}

const texto = (inicio: string): LinhaConta => ({ inicio });

// Fecha a conta de um campo: a regra com os atributos base, as pílulas do que
// veio de fora, o total e o teto. Com `resolvida`, a expressão já diz o resultado.
function fechar(visao: VisaoCalculo, campo: CampoBonus, expressao: string, resolvida = false): LinhaConta {
  const { rotulo, calculado, bonus, total, parcelas, cortadoEm } = visao.linhas.find((l) => l.campo === campo)!;
  const corte = cortadoEm === null ? '' : `, acima do teto: vale ${formatarPassivo(campo, total)}`;
  const inicio = resolvida ? expressao : `${expressao} = ${formatarPassivo(campo, calculado)}`;
  if (parcelas.length === 0) return texto(inicio + corte);
  return { inicio, de: rotulo, campo, parcelas, fim: `= ${formatarPassivo(campo, (calculado ?? 0) + bonus)}${corte}` };
}

// O que um tipo de origem soma direto em cada campo.
function porTipo(visao: VisaoCalculo, tipo: TipoOrigem): LinhaConta[] {
  return visao.linhas
    .map((l) => ({ ...l, parcelas: l.parcelas.filter((p) => p.tipo === tipo && !p.atributos) }))
    .filter((l) => l.parcelas.length > 0)
    .map((l) => ({ inicio: `${l.rotulo}:`, de: l.rotulo, campo: l.campo, parcelas: l.parcelas }));
}

// O que um tipo de origem soma em cada atributo, a partir do valor base.
function porAtributo(visao: VisaoCalculo, tipo: TipoOrigem): LinhaConta[] {
  return visao.atributos
    .map((a) => ({ ...a, parcelas: a.parcelas.filter((p) => p.tipo === tipo) }))
    .filter((a) => a.parcelas.length > 0)
    .map((a) => ({
      inicio: `${a.codigo}: ${n(a.base)}`,
      de: a.codigo,
      parcelas: a.parcelas,
      fim: `= ${n(a.base + somarParcelas(a.parcelas))}`,
    }));
}

function contasFamiliares({ visao, nome = 'Esta ficha', vinculos }: FichaCola) {
  const familiares = vinculos?.familiares ?? [];
  const dono = vinculos?.ligadoA ?? null;
  const frases = [
    ...familiares.map((f) =>
      f.divisao.ligada ? fraseDivisao(f.nome, nome, f.divisao) : `${nome} e ${f.nome} não dividem status.`,
    ),
    ...(dono
      ? [dono.divisao.ligada ? fraseDivisao(nome, dono.nome, dono.divisao) : `${nome} e ${dono.nome} não dividem status.`]
      : []),
  ];

  const bonusDe = ({ nome: outro, afinidade }: Familiar): string[] => {
    if (afinidade === null) return [];
    const inicio = `Com ${outro}, afinidade ${n(afinidade)}`;
    const bonus = bonusAfinidade(afinidade);
    if (!bonus) return [`${inicio}: ainda sem bônus.`];
    // Meio para cima, como as outras porcentagens da ficha.
    const multiplicadores = visao.passivos.porAtributo
      .filter((a) => a.multiplicador)
      .map((a) => {
        const comBonus = Math.floor(((a.multiplicador ?? 0) * (100 + bonus.multiplicador) + 50) / 100);
        return `${a.codigo} ${formatarMultiplicador(comBonus)}`;
      });
    return [
      `${inicio}: ${formatarPorcento(bonus.dano)} na habilidade conjunta e ${formatarPorcento(bonus.multiplicador)} nos multiplicadores${
        multiplicadores.length > 0 ? `: ${multiplicadores.join(', ')}` : ''
      }.`,
    ];
  };
  const bonus = [...familiares, ...(dono ? [dono] : [])].flatMap(bonusDe);

  return {
    divisao: [
      ...(frases.length > 0 ? frases : ['Nenhum vínculo nesta ficha.']).map(texto),
      ...porAtributo(visao, 'familiar'),
      ...porTipo(visao, 'familiar'),
    ],
    afinidade: bonus.map(texto),
  };
}

function contas(ficha: FichaCola) {
  const { sistema, atributos, maestrias, visao, ameaca } = ficha;
  const { recursos, recursosBase, passivos, energia } = visao;
  const niveis = Math.max(0, sistema.nivel - 1);
  const magico = sistema.classe_tipo === 'magico';
  const total = (codigo: CodigoAtributo) => visao.atributos.find((a) => a.codigo === codigo)?.total ?? 0;
  const base = (codigo: CodigoAtributo) => visao.atributos.find((a) => a.codigo === codigo)?.base ?? 0;
  // As contas partem do valor base; o que veio de fora entra nas pílulas.
  const ponto = (codigo: CodigoAtributo) => `${codigo} ${n(base(codigo))}`;
  const dadoDe = (codigo: CodigoAtributo) => comoDado(atributos.find((a) => a.codigo === codigo)?.dado ?? '');

  const porNivel = (cada: number) => ` + ${n(cada)} × ${plural(niveis, 'nível', 'níveis')}`;
  const porReset = (cada: number) => ` + ${n(cada)} × ${plural(sistema.resets, 'reset', 'resets')}`;
  const conDeFamiliar = somarParcelas(
    (visao.atributos.find((a) => a.codigo === 'CON')?.parcelas ?? []).filter((p) => p.tipo === 'familiar'),
  );
  const foraDaCon = [
    ...(total('CON') - recursos.con !== conDeFamiliar ? ['de efeito sem a marca'] : []),
    ...(conDeFamiliar !== 0 ? ['de familiar'] : []),
  ];
  const conFora =
    total('CON') !== recursos.con
      ? [
          texto(
            `A CON do atributo é ${n(total('CON'))}, e só ${n(recursos.con)} entram aqui: o resto vem ${enumerar(foraDaCon)}.`,
          ),
        ]
      : [];

  const dados = passivos.porAtributo.map((a) => {
    const dado = dadoDe(a.codigo);
    if (!dado) return `${a.codigo} ${n(total(a.codigo))}, sem dado`;
    const bonus = a.bonusEfetivoComMaestria ? `+${n(a.bonusEfetivo)}` : `sem maestria, o +${n(a.bonusEfetivo)} não vale`;
    return `${a.codigo} ${n(total(a.codigo))}, ${dado}: ${formatarMultiplicador(a.multiplicador)}, ${bonus}`;
  });

  const atributosPm = `${ponto('INT')} + ${ponto('VON')}`;
  const pm = magico
    ? fechar(visao, 'pm', `${n(recursosBase.pm.base)} de base + ${atributosPm}${porNivel(PM_POR_NIVEL_MAGICO)}`)
    : recursosBase.pm.noPiso
      ? fechar(visao, 'pm', `${atributosPm} = ${n(recursosBase.pm.atributos)}; vale o mínimo, ${n(PISO_PM_FISICO)}`, true)
      : fechar(visao, 'pm', atributosPm);

  const media = (base('INT') + base('VON')) / 2;
  const degrausDes = Math.max(0, Math.floor(base('DES') / ACOES_RAPIDAS_A_CADA));
  const rapidas =
    degrausDes > ACOES_RAPIDAS_MAX
      ? `${ponto('DES')} daria ${n(degrausDes)}; vale o máximo, ${n(ACOES_RAPIDAS_MAX)}`
      : `1 × ${n(degrausDes)} (${ponto('DES')})`;
  const dadoAgi = dadoDe('AGI');

  const equipamento: LinhaConta[] = [
    ...porAtributo(visao, 'equipamento'),
    ...porTipo(visao, 'equipamento'),
  ];
  const manuais = porTipo(visao, 'manual');

  const contagem = contarPorAtributo(maestrias);
  const comMaestria = CODIGOS_ATRIBUTO.filter((c) => contagem[c] > 0).map((c) => `${c} ${n(contagem[c])}`);
  const proximoReset = NIVEIS_RESET[sistema.resets];

  let contaAmeaca: string[] = [];
  if (ameaca) {
    if (ameaca.poderReferencia === null) contaAmeaca = ['Nenhuma Referência de ameaça escolhida.'];
    else if (ameaca.poderReferencia <= 0) contaAmeaca = ['O PC de referência tem Poder total 0: não há nível.'];
    else {
      const parte = Math.round((passivos.poderTotal * 100) / ameaca.poderReferencia);
      contaAmeaca = [
        `${n(passivos.poderTotal)} contra ${n(ameaca.poderReferencia)} do PC de referência: ${n(parte)}%${ameaca.faixa ? `, ${ameaca.faixa}` : ''}`,
      ];
    }
  }

  return {
    dados: dados.map(texto),
    vida: [
      fechar(
        visao,
        'hp',
        `${n(recursosBase.hp.base)} de base${porNivel(HP_POR_NIVEL[magico ? 'magico' : 'fisico'])} + ${n(HP_CON_POR_DEGRAU)} × ${n(centenas(recursosBase.con))} (${ponto('CON')})${porReset(HP_POR_RESET)}`,
      ),
      ...conFora,
    ],
    estamina: [
      fechar(
        visao,
        'estamina',
        `${n(recursosBase.estamina.base)} de base + ${n(ESTAMINA_POR_CON)} × ${n(Math.max(0, recursosBase.con))} de CON${porReset(ESTAMINA_POR_RESET)}`,
      ),
      ...conFora,
    ],
    pm: [pm],
    teto: [
      `Nível ${n(sistema.nivel_energetico)}, categoria ${sistema.categoria_energia}: teto de ${n(energia.teto)}`,
      energia.excedente > 0
        ? `Passam ${n(energia.excedente)}, ${n(Math.floor((energia.excedente * 100) / energia.teto))}% do teto: +${n(energia.bonus)}% na ação de energia`
        : `${magico ? 'O PM' : recursosBase.pm.noPiso ? 'O mínimo da classe' : 'INT + VON'} não passa do teto: sem excedente`,
    ].map(texto),
    carga: [fechar(visao, 'carga', `${formatarDecimal(CARGA_POR_PONTO / 100, 2)} kg × ${n(Math.max(0, base('FOR')))} de FOR`)],
    velocidade: [
      fechar(visao, 'velocidade', `${decimo(VELOCIDADE_POR_100)} m/s × ${n(centenas(base('AGI')))} (${ponto('AGI')})`),
    ],
    reducaoFisica: [
      fechar(visao, 'reducao_fisica', `${decimo(REDUCAO_POR_100)}% × ${n(centenas(base('CON')))} (${ponto('CON')})`),
    ],
    reducaoMagica: [
      fechar(
        visao,
        'reducao_magica',
        `${decimo(REDUCAO_POR_100)}% × ${n(centenas(media))} (média de ${ponto('INT')} e ${ponto('VON')}: ${n(media)})`,
      ),
    ],
    rapidas: [fechar(visao, 'acoes_rapidas', rapidas, degrausDes > ACOES_RAPIDAS_MAX)],
    turno: [
      dadoAgi
        ? fechar(visao, 'acoes_turno', `${n(ACOES_POR_TURNO_DADO[dadoAgi])} (AGI ${dadoAgi})`, true)
        : texto('AGI sem dado: preencha o dado para a conta aparecer'),
    ],
    equipamento: equipamento.length > 0 ? equipamento : [texto('Nenhum equipamento ativo muda esta ficha.')],
    familiares: contasFamiliares(ficha),
    manuais: manuais.length > 0 ? manuais : [texto('Nenhum bônus manual.')],
    poder: [`${visao.atributos.map((a) => n(a.base)).join(' + ')} = ${n(passivos.poderTotal)}`].map(texto),
    ameaca: contaAmeaca.map(texto),
    maestrias: [comMaestria.length > 0 ? `Por atributo: ${comMaestria.join(', ')}` : 'Nenhuma maestria.'].map(texto),
    resets: [
      `${plural(sistema.resets, 'reset', 'resets')}${proximoReset === undefined ? ', o máximo' : `; o próximo vem no nível ${n(proximoReset)}`}`,
    ].map(texto),
    digitado: [
      `Vida base ${n(sistema.hp_base)}, Estamina base ${n(sistema.estamina_base)}${magico ? `, base de PM ${n(sistema.pm_base)}` : ''}, Bônus de Sorte ${n(sistema.bonus_sorte)}, pontos físicos reservados ${n(sistema.pontos_fisicos_reservados)}`,
      `Nível energético ${n(sistema.nivel_energetico)}, categoria ${sistema.categoria_energia}, refinamento ${n(sistema.pontos_refinamento)}`,
    ].map(texto),
  };
}

/** As seções da cola. Sem ficha, ou com ela ainda zerada, só as regras. */
export function montarCola(ficha: FichaCola | null): SecaoCola[] {
  const c = ficha && !fichaZerada(ficha) ? contas(ficha) : null;
  const regra = (titulo: string, frase: string, conta: LinhaConta[] = []): RegraCola => ({ titulo, regra: frase, conta });

  const fator = ficha?.ameaca?.fator ?? FATOR_EXTREMO_PADRAO;
  const limites = LIMITES_AMEACA.map((l) => Math.round(fator ** l * 100));
  const faixas = FAIXAS_AMEACA.map((f, i) =>
    i < limites.length ? `até ${n(limites[i])}%, ${f.nome}` : `acima disso, ${f.nome}`,
  ).join('; ');
  const tetoFisica = decimo(TETO_REDUCAO.fisico.reducao_fisica);
  const tetoMagica = decimo(TETO_REDUCAO.magico.reducao_magica);
  const fechados = `a cada ${n(CENTENA)} pontos fechados`;

  return [
    {
      id: 'atributos',
      titulo: 'Atributos',
      regras: [
        regra('Multiplicador', `Sai do dado do atributo. ${porDado((d) => formatarMultiplicador(MULTIPLICADOR[d]))}.`),
        regra(
          'Bônus efetivo',
          `Sai do mesmo dado e só vale com maestria no atributo. ${porDado((d) => `+${n(BONUS_EFETIVO[d])}`)}.`,
          c?.dados,
        ),
      ],
    },
    {
      id: 'vida',
      titulo: 'Vida',
      regras: [
        regra(
          'Vida máxima',
          `Vida base + ${n(HP_POR_NIVEL.fisico)} (Físico) ou ${n(HP_POR_NIVEL.magico)} (Mágico) por nível acima do 1º + ${n(HP_CON_POR_DEGRAU)} ${fechados} de CON + ${n(HP_POR_RESET)} por reset. O que veio dos níveis de antes do reset já está na Vida base.`,
          c?.vida,
        ),
      ],
    },
    {
      id: 'estamina',
      titulo: 'Estamina',
      regras: [
        regra(
          'Estamina máxima',
          `Estamina base + ${n(ESTAMINA_POR_CON)} × os pontos de CON + ${n(ESTAMINA_POR_RESET)} por reset. Não sobe por nível.`,
          c?.estamina,
        ),
      ],
    },
    {
      id: 'pm',
      titulo: 'PM',
      regras: [
        regra(
          'PM máximo',
          `Classe Física: o maior entre INT + VON e ${n(PISO_PM_FISICO)}. Classe Mágica: base de PM + INT + VON + ${n(PM_POR_NIVEL_MAGICO)} por nível acima do 1º. Nas duas, para no teto.`,
          c?.pm,
        ),
        regra(
          'Teto e excedente',
          `O teto sai do nível energético e da categoria, na tabela abaixo. O que passa dele vira bônus na ação de energia: +${n(EXCEDENTE_BONUS_POR_DEGRAU)}% a cada ${n(EXCEDENTE_DEGRAU_PERCENTUAL)}% do teto, até +${n(EXCEDENTE_BONUS_MAX)}%. Na classe Física conta INT + VON ou o piso de ${n(PISO_PM_FISICO)}, o que for maior; na Mágica, o PM inteiro.`,
          c?.teto,
        ),
      ],
    },
    {
      id: 'passivos',
      titulo: 'Passivos',
      regras: [
        regra('Carga', `${formatarDecimal(CARGA_POR_PONTO / 100, 2)} kg por ponto de FOR, arredondado para o kg mais próximo.`, c?.carga),
        regra('Velocidade', `${decimo(VELOCIDADE_POR_100)} m/s ${fechados} de AGI.`, c?.velocidade),
        regra(
          'Redução física',
          `${decimo(REDUCAO_POR_100)}% ${fechados} de CON. Teto de ${tetoFisica}% na classe Física; a Mágica não tem teto próprio.`,
          c?.reducaoFisica,
        ),
        regra(
          'Redução mágica',
          `${decimo(REDUCAO_POR_100)}% ${fechados} da média de INT e VON. Teto de ${tetoMagica}% na classe Mágica; a Física não tem teto próprio.`,
          c?.reducaoMagica,
        ),
        regra('Ações rápidas', `1 a cada ${n(ACOES_RAPIDAS_A_CADA)} de DES, no máximo ${n(ACOES_RAPIDAS_MAX)}.`, c?.rapidas),
        regra(
          'Ações por turno',
          `Pelo dado de AGI, mais as ações extras das maestrias de AGI. ${porDado((d) => n(ACOES_POR_TURNO_DADO[d]))}.`,
          c?.turno,
        ),
      ],
    },
    {
      id: 'equipamentos',
      titulo: 'Equipamentos e bônus',
      regras: [
        regra(
          'Equipamento ativo',
          'Efeito fixo soma o valor; efeito percentual é uma porcentagem da base sem equipamento. Efeito de dano não entra na ficha. A CON de equipamento só aumenta Vida e Estamina com a marca ligada no efeito.',
          c?.equipamento,
        ),
        regra('Bônus manual', 'Soma por cima do calculado, com a nota de onde veio.', c?.manuais),
        regra(
          'Ordem da conta',
          'Atributo base, efeitos de atributo e o que veio de familiares; depois recursos e passivos; depois os efeitos e o recebido de familiares sobre eles; depois os bônus manuais; por último os tetos.',
        ),
        regra(
          'Arredondamento',
          `Centena fechada não deixa sobra: ${n(CENTENA - 1)} pontos não dão nada, ${n(CENTENA)} dão o primeiro degrau. O efeito percentual de equipamento arredonda meio para cima.`,
        ),
      ],
    },
    {
      id: 'familiares',
      titulo: 'Familiares',
      regras: [
        regra(
          'Divisão de status',
          `O mestre liga por vínculo e escolhe de 1% a ${n(DIVISAO_MAX)}%, quem recebe e o que divide. A porcentagem é do valor base de quem dá, sem equipamento, e arredonda meio para cima. Vida, Estamina e PM usam o máximo de quem dá, sem o que ele recebeu de outro vínculo. A CON recebida não aumenta Vida nem Estamina. Quem cede não perde nada, e o recebido não é repassado.`,
          c?.familiares.divisao,
        ),
        regra(
          'Bônus de afinidade',
          `A cada ${n(AFINIDADE_A_CADA)} de afinidade, até ${n(AFINIDADE_MAX)}: ${formatarPorcento(AFINIDADE_DANO)} de dano em habilidade conjunta e ${formatarPorcento(AFINIDADE_MULTIPLICADOR)} nos multiplicadores de dano e de defesa, em combate juntos. O app mostra e não soma. Os bônus de familiares diferentes não somam: vale o de um só.`,
          c?.familiares.afinidade,
        ),
      ],
    },
    {
      id: 'poder',
      titulo: 'Poder e ameaça',
      regras: [
        regra('Poder total', 'Soma dos valores de todos os atributos, sem equipamento nem o que veio de familiares.', c?.poder),
        regra(
          'Nível de ameaça',
          `Compara o Poder total com o do PC de referência, em escala logarítmica. O fator extremo da mesa, ${fator.toLocaleString('pt-BR')} (padrão ${n(FATOR_EXTREMO_PADRAO)}), diz quantas vezes mais forte já é o extremo. Limites aproximados: ${faixas}.`,
          c?.ameaca,
        ),
      ],
    },
    {
      id: 'maestrias',
      titulo: 'Maestrias e resets',
      regras: [
        regra(
          'Maestria',
          `Subir de nível custa ${enumerar(CUSTO_PROXIMO_NIVEL.map(n))} pontos, nessa ordem. O nível máximo é ${n(NIVEL_MAESTRIA_MAX)}, com até ${n(MAESTRIAS_POR_ATRIBUTO_MAX)} maestrias por atributo. Maestria de reset não sobe.`,
          c?.maestrias,
        ),
        regra(
          'Resets',
          `Nos níveis ${enumerar(NIVEIS_RESET.map(n))}, até ${n(NIVEIS_RESET.length)} resets. No reset, a Vida e o PM ganhos por nível entram na base, e o nível volta para 1.`,
          c?.resets,
        ),
      ],
    },
    {
      id: 'digitado',
      titulo: 'O que é digitado à mão',
      regras: [
        regra(
          'Bases',
          `Ficha nova começa com Vida base ${n(BASES_FICHA_NOVA.fisico.hp)} e Estamina base ${n(BASES_FICHA_NOVA.fisico.estamina)} na classe Física; ${n(BASES_FICHA_NOVA.magico.hp)}, ${n(BASES_FICHA_NOVA.magico.estamina)} e base de PM ${n(PM_BASE_NOVA)} na Mágica.`,
        ),
        regra(
          'Sem conta nenhuma',
          `Vida, Estamina e PM atuais (vazio é o máximo), Bônus de Sorte (0 a ${n(BONUS_SORTE_MAX)}), pontos físicos reservados e, na energia, o nível energético (0 a ${n(TETO_PM.length - 1)}), a categoria (${enumerar(CATEGORIAS_ENERGIA)}) e o refinamento.`,
          c?.digitado,
        ),
      ],
    },
  ];
}

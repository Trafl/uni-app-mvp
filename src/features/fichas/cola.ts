import { formatarInteiro, formatarMultiplicador, formatarPassivo, ROTULOS_BONUS, type VisaoCalculo } from './calculo';
import type { FichaSistema } from './calculo';
import { FAIXAS_AMEACA, FATOR_EXTREMO_PADRAO, LIMITES_AMEACA } from './faixaAmeaca';
import { centenas } from './regras/aritmetica';
import { type CampoBonus } from './regras/bonus';
import { contarPorAtributo } from './regras/maestrias';
import {
  ACOES_POR_TURNO_DADO,
  ACOES_RAPIDAS_A_CADA,
  ACOES_RAPIDAS_MAX,
  BASES_FICHA_NOVA,
  BONUS_EFETIVO,
  BONUS_SORTE_MAX,
  CARGA_POR_100,
  CATEGORIAS_ENERGIA,
  CENTENA,
  CODIGOS_ATRIBUTO,
  CUSTO_PROXIMO_NIVEL,
  DADOS,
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
};

export type RegraCola = { titulo: string; regra: string; conta: string[] };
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
    visao.linhas.every((l) => l.bonusItens.length === 0 && l.efeitosItens.length === 0) &&
    visao.atributos.every((a) => a.parcelas.length === 0)
  );
}

function somar(quantia: number, texto: string, origem: string): string {
  return ` ${quantia < 0 ? '−' : '+'} ${texto} (${origem})`;
}

// O que equipamento e bônus manual somam num campo, com a origem.
function parcelasDe(visao: VisaoCalculo, campo: CampoBonus, tipo: 'efeitos' | 'bonus'): string {
  const linha = visao.linhas.find((l) => l.campo === campo)!;
  const itens =
    tipo === 'efeitos'
      ? linha.efeitosItens.map((p) => ({ quantia: p.quantia, origem: p.origem }))
      : linha.bonusItens.map((b) => ({ quantia: b.valor, origem: b.nota?.trim() || 'bônus manual' }));
  return itens
    .filter((i) => i.quantia !== 0)
    .map((i) => somar(i.quantia, formatarPassivo(campo, Math.abs(i.quantia)), i.origem))
    .join('');
}

// Fecha a conta de um campo: a regra, o que veio de fora, o total e o teto.
// Com `resolvida`, a expressão já diz o resultado, e o total só vem se mudar.
function fechar(visao: VisaoCalculo, campo: CampoBonus, expressao: string, resolvida = false): string {
  const linha = visao.linhas.find((l) => l.campo === campo)!;
  const extras = parcelasDe(visao, campo, 'efeitos') + parcelasDe(visao, campo, 'bonus');
  if (linha.total === null) return `${expressao}${extras}`;
  const soma = (linha.calculado ?? 0) + linha.efeitos + linha.bonus;
  const corte = linha.cortadoEm === null ? '' : `, acima do teto: vale ${formatarPassivo(campo, linha.total)}`;
  const resultado = resolvida && extras === '' ? '' : ` = ${formatarPassivo(campo, soma)}`;
  return `${expressao}${extras}${resultado}${corte}`;
}

function contas(ficha: FichaCola) {
  const { sistema, atributos, maestrias, visao, ameaca } = ficha;
  const { recursos, passivos, energia } = visao;
  const niveis = Math.max(0, sistema.nivel - 1);
  const magico = sistema.classe_tipo === 'magico';
  const total = (codigo: CodigoAtributo) => visao.atributos.find((a) => a.codigo === codigo)?.total ?? 0;
  const ponto = (codigo: CodigoAtributo) => `${codigo} ${n(total(codigo))}`;
  const dadoDe = (codigo: CodigoAtributo) => comoDado(atributos.find((a) => a.codigo === codigo)?.dado ?? '');

  const porNivel = (cada: number) => ` + ${n(cada)} × ${plural(niveis, 'nível', 'níveis')}`;
  const porReset = (cada: number) => ` + ${n(cada)} × ${plural(sistema.resets, 'reset', 'resets')}`;
  const conFora =
    total('CON') !== recursos.con
      ? [`A CON do atributo é ${n(total('CON'))}, e só ${n(recursos.con)} entram aqui: o resto vem de efeito sem a marca.`]
      : [];

  const dados = passivos.porAtributo.map((a) => {
    const dado = dadoDe(a.codigo);
    if (!dado) return `${ponto(a.codigo)}, sem dado`;
    const bonus = a.bonusEfetivoComMaestria ? `+${n(a.bonusEfetivo)}` : `sem maestria, o +${n(a.bonusEfetivo)} não vale`;
    return `${ponto(a.codigo)}, ${dado}: ${formatarMultiplicador(a.multiplicador)}, ${bonus}`;
  });

  const atributosPm = `INT ${n(total('INT'))} + VON ${n(total('VON'))}`;
  const pm = magico
    ? fechar(visao, 'pm', `${n(recursos.pm.base)} de base + ${atributosPm}${porNivel(PM_POR_NIVEL_MAGICO)}`)
    : recursos.pm.noPiso
      ? fechar(visao, 'pm', `${atributosPm} = ${n(recursos.pm.atributos)}; vale o mínimo, ${n(PISO_PM_FISICO)}`, true)
      : fechar(visao, 'pm', atributosPm);

  const media = (total('INT') + total('VON')) / 2;
  const degrausDes = Math.max(0, Math.floor(total('DES') / ACOES_RAPIDAS_A_CADA));
  const rapidas =
    degrausDes > ACOES_RAPIDAS_MAX
      ? `${ponto('DES')} daria ${n(degrausDes)}; vale o máximo, ${n(ACOES_RAPIDAS_MAX)}`
      : `1 × ${n(degrausDes)} (${ponto('DES')})`;
  const dadoAgi = dadoDe('AGI');
  const extrasAgi = maestrias.filter((m) => m.atributo === 'AGI').reduce((s, m) => s + (m.acoesExtras ?? 0), 0);

  const equipamento = [
    ...visao.atributos
      .filter((a) => a.efeitos !== 0)
      .map(
        (a) =>
          `${a.codigo}: ${n(a.base)}${a.parcelas
            .filter((p) => p.quantia !== 0)
            .map((p) => somar(p.quantia, n(Math.abs(p.quantia)), p.origem))
            .join('')} = ${n(a.total)}`,
      ),
    ...visao.linhas
      .filter((l) => l.efeitos !== 0)
      .map((l) => `${ROTULOS_BONUS[l.campo]}:${parcelasDe(visao, l.campo, 'efeitos')}`),
  ];
  const manuais = visao.linhas
    .filter((l) => l.bonusItens.length > 0)
    .map((l) => `${ROTULOS_BONUS[l.campo]}:${parcelasDe(visao, l.campo, 'bonus')}`);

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
    dados,
    vida: [
      fechar(
        visao,
        'hp',
        `${n(recursos.hp.base)} de base${porNivel(HP_POR_NIVEL[magico ? 'magico' : 'fisico'])} + ${n(HP_CON_POR_DEGRAU)} × ${n(centenas(recursos.con))} (CON ${n(recursos.con)})${porReset(HP_POR_RESET)}`,
      ),
      ...conFora,
    ],
    estamina: [
      fechar(
        visao,
        'estamina',
        `${n(recursos.estamina.base)} de base + ${n(ESTAMINA_POR_CON)} × ${n(Math.max(0, recursos.con))} de CON${porReset(ESTAMINA_POR_RESET)}`,
      ),
      ...conFora,
    ],
    pm: [pm],
    teto: [
      `Nível ${n(sistema.nivel_energetico)}, categoria ${sistema.categoria_energia}: teto de ${n(energia.teto)}`,
      energia.excedente > 0
        ? `Passam ${n(energia.excedente)}, ${n(Math.floor((energia.excedente * 100) / energia.teto))}% do teto: +${n(energia.bonus)}% na ação de energia`
        : `${magico ? 'O PM' : 'INT + VON'} não passa do teto: sem excedente`,
    ],
    carga: [fechar(visao, 'carga', `${n(CARGA_POR_100)} kg × ${n(centenas(total('FOR')))} (${ponto('FOR')})`)],
    velocidade: [
      fechar(visao, 'velocidade', `${decimo(VELOCIDADE_POR_100)} m/s × ${n(centenas(total('AGI')))} (${ponto('AGI')})`),
    ],
    reducaoFisica: [
      fechar(visao, 'reducao_fisica', `${decimo(REDUCAO_POR_100)}% × ${n(centenas(total('CON')))} (${ponto('CON')})`),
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
        ? fechar(
            visao,
            'acoes_turno',
            `${n(ACOES_POR_TURNO_DADO[dadoAgi])} (AGI ${dadoAgi})${extrasAgi === 0 ? '' : somar(extrasAgi, n(Math.abs(extrasAgi)), 'maestrias de AGI')}`,
          )
        : 'AGI sem dado: preencha o dado para a conta aparecer',
    ],
    equipamento: equipamento.length > 0 ? equipamento : ['Nenhum equipamento ativo muda esta ficha.'],
    manuais: manuais.length > 0 ? manuais : ['Nenhum bônus manual.'],
    poder: [`${visao.atributos.map((a) => n(a.base)).join(' + ')} = ${n(passivos.poderTotal)}`],
    ameaca: contaAmeaca,
    maestrias: [comMaestria.length > 0 ? `Por atributo: ${comMaestria.join(', ')}` : 'Nenhuma maestria.'],
    resets: [
      `${plural(sistema.resets, 'reset', 'resets')}${proximoReset === undefined ? ', o máximo' : `; o próximo vem no nível ${n(proximoReset)}`}`,
    ],
    digitado: [
      `Vida base ${n(sistema.hp_base)}, Estamina base ${n(sistema.estamina_base)}${magico ? `, base de PM ${n(sistema.pm_base)}` : ''}, Bônus de Sorte ${n(sistema.bonus_sorte)}, pontos físicos reservados ${n(sistema.pontos_fisicos_reservados)}`,
      `Nível energético ${n(sistema.nivel_energetico)}, categoria ${sistema.categoria_energia}, refinamento ${n(sistema.pontos_refinamento)}`,
    ],
  };
}

/** As seções da cola. Sem ficha, ou com ela ainda zerada, só as regras. */
export function montarCola(ficha: FichaCola | null): SecaoCola[] {
  const c = ficha && !fichaZerada(ficha) ? contas(ficha) : null;
  const regra = (titulo: string, texto: string, conta?: string[]): RegraCola => ({ titulo, regra: texto, conta: conta ?? [] });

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
          `Estamina base + ${n(ESTAMINA_POR_CON)} por ponto de CON + ${n(ESTAMINA_POR_RESET)} por reset. Não sobe por nível.`,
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
          `O teto sai do nível energético e da categoria, na tabela abaixo. O que passa dele vira bônus na ação de energia: +${n(EXCEDENTE_BONUS_POR_DEGRAU)}% a cada ${n(EXCEDENTE_DEGRAU_PERCENTUAL)}% do teto, até +${n(EXCEDENTE_BONUS_MAX)}%. Na classe Física só conta INT + VON; na Mágica, o PM inteiro.`,
          c?.teto,
        ),
      ],
    },
    {
      id: 'passivos',
      titulo: 'Passivos',
      regras: [
        regra('Carga', `${n(CARGA_POR_100)} kg ${fechados} de FOR.`, c?.carga),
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
          'Atributo base e efeitos de atributo; depois recursos e passivos; depois os efeitos sobre eles; depois os bônus manuais; por último os tetos.',
        ),
        regra(
          'Arredondamento',
          `Centena fechada não deixa sobra: ${n(CENTENA - 1)} pontos não dão nada, ${n(CENTENA)} dão o primeiro degrau. O efeito percentual de equipamento arredonda meio para cima.`,
        ),
      ],
    },
    {
      id: 'poder',
      titulo: 'Poder e ameaça',
      regras: [
        regra('Poder total', 'Soma dos valores de todos os atributos, sem equipamento.', c?.poder),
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

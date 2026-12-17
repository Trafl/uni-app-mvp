import { meioParaCima, porCem } from './aritmetica';
import {
  ACOES_POR_TURNO_DADO,
  ACOES_RAPIDAS_A_CADA,
  ACOES_RAPIDAS_MAX,
  BONUS_EFETIVO,
  CARGA_POR_100,
  CODIGOS_ATRIBUTO,
  MULTIPLICADOR,
  REDUCAO_FISICA_POR_100,
  REDUCAO_MAGICA_POR_100,
  VELOCIDADE_POR_100,
  comoDado,
  type CodigoAtributo,
  type Dado,
} from './tabelas';
import type { AtributoEntrada, MaestriaEntrada } from './tipos';

export type AtributoCalculado = {
  codigo: CodigoAtributo;
  // null quando o dado está vazio.
  multiplicador: number | null;
  bonusEfetivo: number | null;
  // Bônus efetivo só vale com maestria no atributo (spec 5.11).
  bonusEfetivoComMaestria: boolean;
};

export type Passivos = {
  poderTotal: number;
  porAtributo: AtributoCalculado[];
  // Carga em kg inteiros; demais campos em décimos (uma casa decimal).
  carga: number;
  velocidade: number;
  reducaoFisica: number;
  reducaoMagica: number;
  acoesRapidas: number;
  acoesPorTurno: number | null;
};

export type EntradaPassivos = {
  atributos: readonly AtributoEntrada[];
  maestrias?: readonly MaestriaEntrada[];
};

function mapaAtributos(atributos: readonly AtributoEntrada[]) {
  const mapa = new Map<CodigoAtributo, AtributoEntrada>();
  for (const a of atributos) mapa.set(a.codigo, a);
  return mapa;
}

export function pontosDe(atributos: readonly AtributoEntrada[], codigo: CodigoAtributo): number {
  const a = atributos.find((x) => x.codigo === codigo);
  return a?.pontosOverride ?? a?.valor ?? 0;
}

function dadoDe(atributos: readonly AtributoEntrada[], codigo: CodigoAtributo): Dado | null {
  const a = atributos.find((x) => x.codigo === codigo);
  return a ? comoDado(a.dado) : null;
}

export function calcularPassivos(entrada: EntradaPassivos): Passivos {
  const { atributos, maestrias = [] } = entrada;
  const mapa = mapaAtributos(atributos);
  const comMaestria = new Set(maestrias.map((m) => m.atributo));

  const porAtributo: AtributoCalculado[] = CODIGOS_ATRIBUTO.map((codigo) => {
    const dado = mapa.has(codigo) ? comoDado(mapa.get(codigo)!.dado) : null;
    return {
      codigo,
      multiplicador: dado ? MULTIPLICADOR[dado] : null,
      bonusEfetivo: dado ? BONUS_EFETIVO[dado] : null,
      bonusEfetivoComMaestria: comMaestria.has(codigo),
    };
  });

  const forca = pontosDe(atributos, 'FOR');
  const constituicao = pontosDe(atributos, 'CON');
  const destreza = pontosDe(atributos, 'DES');
  const agilidade = pontosDe(atributos, 'AGI');
  const inteligencia = pontosDe(atributos, 'INT');
  const forcaVontade = pontosDe(atributos, 'VON');

  const carga = porCem(forca, CARGA_POR_100, 0);
  const velocidade = porCem(agilidade, VELOCIDADE_POR_100, 1);
  const reducaoFisica = porCem(constituicao, REDUCAO_FISICA_POR_100, 1);
  // Redução mágica: média de INT e VON, +4% por 100 pontos.
  const reducaoMagica = meioParaCima(
    (inteligencia + forcaVontade) * REDUCAO_MAGICA_POR_100,
    100 * 100 * 2,
    1,
  );
  const acoesRapidas = Math.min(
    ACOES_RAPIDAS_MAX,
    Math.max(0, Math.floor(destreza / ACOES_RAPIDAS_A_CADA)),
  );

  const dadoAgi = dadoDe(atributos, 'AGI');
  const acoesExtras = maestrias
    .filter((m) => m.atributo === 'AGI')
    .reduce((soma, m) => soma + (m.acoesExtras ?? 0), 0);
  const acoesPorTurno = dadoAgi ? ACOES_POR_TURNO_DADO[dadoAgi] + acoesExtras : null;

  const poderTotal = atributos.reduce((soma, a) => soma + a.valor, 0);

  return {
    poderTotal,
    porAtributo,
    carga,
    velocidade,
    reducaoFisica,
    reducaoMagica,
    acoesRapidas,
    acoesPorTurno,
  };
}

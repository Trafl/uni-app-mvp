import {
  CUSTO_PROXIMO_NIVEL,
  MAESTRIAS_POR_ATRIBUTO_MAX,
  NIVEL_MAESTRIA_MAX,
  CODIGOS_ATRIBUTO,
  type CodigoAtributo,
} from './tabelas';

export type TipoMaestria = 'aprendizado' | 'reset';

export type MaestriaNivel = {
  tipo?: TipoMaestria;
  nivel: number;
  pontos: number;
};

export type ProximoNivel = {
  nivelAtual: number;
  proximoNivel: number | null;
  pontos: number;
  custoProximo: number | null;
  faltaParaProximo: number | null;
  travada: boolean;
  tipoReset: boolean;
};

export function proximoNivel(maestria: MaestriaNivel): ProximoNivel {
  const { nivel, pontos } = maestria;
  const tipoReset = maestria.tipo === 'reset';
  if (tipoReset || nivel >= NIVEL_MAESTRIA_MAX) {
    return {
      nivelAtual: nivel,
      proximoNivel: null,
      pontos,
      custoProximo: null,
      faltaParaProximo: null,
      travada: true,
      tipoReset,
    };
  }
  const custoProximo = CUSTO_PROXIMO_NIVEL[nivel - 1];
  return {
    nivelAtual: nivel,
    proximoNivel: nivel + 1,
    pontos,
    custoProximo,
    faltaParaProximo: Math.max(0, custoProximo - pontos),
    travada: false,
    tipoReset: false,
  };
}

export function contarPorAtributo(
  maestrias: readonly { atributo: CodigoAtributo }[],
): Record<CodigoAtributo, number> {
  const contagem = Object.fromEntries(CODIGOS_ATRIBUTO.map((c) => [c, 0])) as Record<
    CodigoAtributo,
    number
  >;
  for (const m of maestrias) {
    contagem[m.atributo] += 1;
  }
  return contagem;
}

export function atributoTemMaestria(
  maestrias: readonly { atributo: CodigoAtributo }[],
  codigo: CodigoAtributo,
): boolean {
  return maestrias.some((m) => m.atributo === codigo);
}

export function excedeLimiteMaestrias(
  contagem: Record<CodigoAtributo, number>,
): CodigoAtributo[] {
  return CODIGOS_ATRIBUTO.filter((c) => contagem[c] > MAESTRIAS_POR_ATRIBUTO_MAX);
}

import {
  ESTAMINA_POR_NIVEL,
  ESTAMINA_POR_RESET,
  HP_CON_A_CADA,
  HP_CON_POR_DEGRAU,
  HP_POR_NIVEL,
  HP_POR_RESET,
  NIVEIS_RESET,
  PM_POR_NIVEL_MAGICO,
} from './tabelas';
import type { AtributoEntrada, ClasseTipo } from './tipos';
import { pontosDe } from './passivos';

export type EntradaRecursos = {
  nivel: number;
  resets: number;
  classeTipo: ClasseTipo;
  hpBase: number;
  estaminaBase: number;
  atributos: readonly AtributoEntrada[];
};

export type Recursos = {
  hpMaximo: number;
  estaminaMaxima: number;
  pmMaximo: number;
  hp: {
    base: number;
    porNivel: number;
    porConstituicao: number;
    porReset: number;
  };
  estamina: {
    base: number;
    porNivel: number;
    porReset: number;
  };
  pm: {
    atributos: number;
    porNivelMagico: number;
  };
};

// Níveis ganhos para o HP: ciclos anteriores completos + nível atual.
export function niveisGanhos(nivel: number, resets: number): number {
  const ciclosAnteriores = NIVEIS_RESET.slice(0, Math.max(0, resets))
    .reduce((soma, nivelReset) => soma + (nivelReset - 1), 0);
  return ciclosAnteriores + Math.max(0, nivel - 1);
}

export function calcularRecursos(entrada: EntradaRecursos): Recursos {
  const { nivel, resets, classeTipo, hpBase, estaminaBase, atributos } = entrada;
  const ganhos = niveisGanhos(nivel, resets);

  const hpPorNivel = HP_POR_NIVEL[classeTipo] * ganhos;
  const con = pontosDe(atributos, 'CON');
  const hpPorConstituicao = HP_CON_POR_DEGRAU * Math.max(0, Math.floor(con / HP_CON_A_CADA));
  const hpPorReset = HP_POR_RESET * resets;
  const hpMaximo = hpBase + hpPorNivel + hpPorConstituicao + hpPorReset;

  // A Estamina conta só os níveis do ciclo atual (spec 16.2, a confirmar).
  const estPorNivel = ESTAMINA_POR_NIVEL[classeTipo] * Math.max(0, nivel - 1);
  const estPorReset = ESTAMINA_POR_RESET * resets;
  const estaminaMaxima = estaminaBase + estPorNivel + estPorReset;

  const pmAtributos = pontosDe(atributos, 'INT') + pontosDe(atributos, 'VON');
  const pmPorNivel = classeTipo === 'magico' ? PM_POR_NIVEL_MAGICO * Math.max(0, nivel - 1) : 0;
  const pmMaximo = pmAtributos + pmPorNivel;

  return {
    hpMaximo,
    estaminaMaxima,
    pmMaximo,
    hp: {
      base: hpBase,
      porNivel: hpPorNivel,
      porConstituicao: hpPorConstituicao,
      porReset: hpPorReset,
    },
    estamina: {
      base: estaminaBase,
      porNivel: estPorNivel,
      porReset: estPorReset,
    },
    pm: {
      atributos: pmAtributos,
      porNivelMagico: pmPorNivel,
    },
  };
}

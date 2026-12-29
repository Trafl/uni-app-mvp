import { centenas } from './aritmetica';
import {
  ESTAMINA_POR_CON,
  ESTAMINA_POR_RESET,
  EXCEDENTE_BONUS_MAX,
  EXCEDENTE_BONUS_POR_DEGRAU,
  EXCEDENTE_DEGRAU_PERCENTUAL,
  HP_CON_POR_DEGRAU,
  HP_POR_NIVEL,
  HP_POR_RESET,
  PISO_PM_FISICO,
  PM_POR_NIVEL_MAGICO,
  TETO_PM,
  type CategoriaEnergia,
} from './tabelas';
import type { AtributoEntrada, ClasseTipo } from './tipos';
import { pontosDe } from './passivos';

export type EntradaRecursos = {
  nivel: number;
  resets: number;
  classeTipo: ClasseTipo;
  hpBase: number;
  estaminaBase: number;
  // Só a classe Mágica usa.
  pmBase: number;
  // A CON daqui é a que conta para Vida e Estamina (spec 6.10).
  atributos: readonly AtributoEntrada[];
};

export type Recursos = {
  hpMaximo: number;
  estaminaMaxima: number;
  // Antes do teto do nível energético.
  pmMaximo: number;
  // CON usada na Vida e na Estamina.
  con: number;
  hp: {
    base: number;
    porNivel: number;
    porConstituicao: number;
    porReset: number;
  };
  estamina: {
    base: number;
    porConstituicao: number;
    porReset: number;
  };
  pm: {
    // Zero na classe Física.
    base: number;
    // INT + VON.
    atributos: number;
    porNivelMagico: number;
    // Classe Física com INT + VON abaixo de 300: vale o piso.
    noPiso: boolean;
  };
};

/** Ganho por nível do ciclo atual: níveis acima do 1º (spec 5.11). */
export function ganhoPorNivel(nivel: number, classeTipo: ClasseTipo): { hp: number; pm: number } {
  const niveis = Math.max(0, nivel - 1);
  return {
    hp: HP_POR_NIVEL[classeTipo] * niveis,
    pm: classeTipo === 'magico' ? PM_POR_NIVEL_MAGICO * niveis : 0,
  };
}

export function calcularRecursos(entrada: EntradaRecursos): Recursos {
  const { nivel, resets, classeTipo, hpBase, estaminaBase, pmBase, atributos } = entrada;
  // Os ciclos anteriores já estão nas bases: o app não os soma (Códice 7.3).
  const ganho = ganhoPorNivel(nivel, classeTipo);
  const con = pontosDe(atributos, 'CON');

  const hp = {
    base: hpBase,
    porNivel: ganho.hp,
    porConstituicao: HP_CON_POR_DEGRAU * centenas(con),
    porReset: HP_POR_RESET * resets,
  };
  const estamina = {
    base: estaminaBase,
    porConstituicao: ESTAMINA_POR_CON * Math.max(0, con),
    porReset: ESTAMINA_POR_RESET * resets,
  };
  const pmAtributos = pontosDe(atributos, 'INT') + pontosDe(atributos, 'VON');
  const pm = {
    base: classeTipo === 'magico' ? pmBase : 0,
    atributos: pmAtributos,
    porNivelMagico: ganho.pm,
    noPiso: classeTipo === 'fisico' && pmAtributos < PISO_PM_FISICO,
  };

  return {
    hpMaximo: hp.base + hp.porNivel + hp.porConstituicao + hp.porReset,
    estaminaMaxima: estamina.base + estamina.porConstituicao + estamina.porReset,
    pmMaximo: pm.noPiso ? PISO_PM_FISICO : pm.base + pm.atributos + pm.porNivelMagico,
    con,
    hp,
    estamina,
    pm,
  };
}

/** Teto de PM do nível energético e da categoria (spec 5.12). */
export function tetoPm(nivelEnergetico: number, categoria: string): number {
  const linha = TETO_PM[Math.min(TETO_PM.length - 1, Math.max(0, Math.trunc(nivelEnergetico)))];
  return linha[categoria as CategoriaEnergia] ?? linha.D;
}

/** PM que passa do teto e o bônus que ele dá na ação de energia, em %. */
export function excedentePm(pm: number, teto: number): { quantia: number; bonus: number } {
  const quantia = Math.max(0, pm - teto);
  const bonus = Math.min(
    EXCEDENTE_BONUS_MAX,
    EXCEDENTE_BONUS_POR_DEGRAU * Math.floor((quantia * 100) / (teto * EXCEDENTE_DEGRAU_PERCENTUAL)),
  );
  return { quantia, bonus };
}

export type FichaParaReset = {
  nivel: number;
  resets: number;
  classe_tipo: string;
  hp_base: number;
  pm_base: number;
};

/**
 * O que muda na ficha ao registrar um reset: o ganho por nível do ciclo entra
 * nas bases, o reset sobe e o nível volta para 1 (Códice 7.3). Os +1.000 de
 * Vida e +500 de Estamina já saem do campo Resets.
 */
export function registrarReset(ficha: FichaParaReset): Pick<FichaParaReset, 'nivel' | 'resets' | 'hp_base' | 'pm_base'> {
  const ganho = ganhoPorNivel(ficha.nivel, ficha.classe_tipo as ClasseTipo);
  return {
    nivel: 1,
    resets: ficha.resets + 1,
    hp_base: ficha.hp_base + ganho.hp,
    pm_base: ficha.pm_base + ganho.pm,
  };
}

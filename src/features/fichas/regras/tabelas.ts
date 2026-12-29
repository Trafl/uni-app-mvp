export const CODIGOS_ATRIBUTO = ['FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR'] as const;

export type CodigoAtributo = (typeof CODIGOS_ATRIBUTO)[number];

export const DADOS = ['D4', 'D6', 'D8', 'D10', 'D12', 'D20', 'D100'] as const;

export type Dado = (typeof DADOS)[number];

export function comoDado(valor: string): Dado | null {
  const normalizado = valor.trim().toUpperCase();
  return (DADOS as readonly string[]).includes(normalizado) ? (normalizado as Dado) : null;
}

// Multiplicador inteiro, como no Códice: D4 é ×130, nunca ×1,30.
export const MULTIPLICADOR: Record<Dado, number> = {
  D4: 130,
  D6: 200,
  D8: 260,
  D10: 330,
  D12: 390,
  D20: 650,
  D100: 1300,
};

export const BONUS_EFETIVO: Record<Dado, number> = {
  D4: 1,
  D6: 2,
  D8: 2,
  D10: 2,
  D12: 3,
  D20: 4,
  D100: 20,
};

export const ACOES_POR_TURNO_DADO: Record<Dado, number> = {
  D4: 1,
  D6: 2,
  D8: 2,
  D10: 3,
  D12: 3,
  D20: 4,
  D100: 5,
};

// Custo em pontos para sair do nível i para o i+1 (níveis 1 a 4).
export const CUSTO_PROXIMO_NIVEL = [100, 200, 400, 800] as const;

// Códice 5.3: ação física, ação mágica de origem física, ação mágica de
// origem externa que envolve o corpo, defesa ou esquiva, ação puramente mágica.
export const CUSTOS_ESTAMINA = [100, 140, 90, 50, 0] as const;

export const NIVEL_MAESTRIA_MAX = 5;
export const MAESTRIAS_POR_ATRIBUTO_MAX = 5;

// Níveis de reset do Códice (150, 300, ..., 999).
export const NIVEIS_RESET = [150, 300, 450, 600, 750, 900, 999] as const;

export const HP_POR_NIVEL = { fisico: 200, magico: 75 } as const;
export const ESTAMINA_POR_CON = 8;
export const HP_POR_RESET = 1000;
export const ESTAMINA_POR_RESET = 500;
export const PM_POR_NIVEL_MAGICO = 4;
// Classe Física: o PM é INT + VON, nunca abaixo deste piso.
export const PISO_PM_FISICO = 300;

// Bases de ficha nova (Códice 1.4). O banco repete as da classe Física e a de PM
// como padrão das colunas, e importar_ficha repete as da Mágica.
export const BASES_FICHA_NOVA = {
  fisico: { hp: 1200, estamina: 600 },
  magico: { hp: 500, estamina: 300 },
} as const;
export const PM_BASE_NOVA = 600;

// Centena fechada: os benefícios contam a cada 100 pontos completos.
export const CENTENA = 100;

// Carga por ponto de FOR, em centésimos de kg (0,75 kg): não espera a centena
// fechar (mestre, 29/12/2026).
export const CARGA_POR_PONTO = 75;

// Por 100 pontos fechados, na unidade interna do campo: décimos na velocidade
// (4 m/s = 40) e nas reduções (0,5% = 5).
export const VELOCIDADE_POR_100 = 40;
export const REDUCAO_POR_100 = 5;

export const CATEGORIAS_ENERGIA = ['D', 'C', 'B', 'A', 'S'] as const;
export type CategoriaEnergia = (typeof CATEGORIAS_ENERGIA)[number];

// Teto de PM por nível energético (linha, 0 a 5) e categoria (Códice, capítulo 6).
export const TETO_PM: readonly Record<CategoriaEnergia, number>[] = [
  { D: 100, C: 120, B: 140, A: 170, S: 210 },
  { D: 250, C: 300, B: 360, A: 430, S: 520 },
  { D: 620, C: 750, B: 900, A: 1080, S: 1290 },
  { D: 1550, C: 1860, B: 2230, A: 2680, S: 3220 },
  { D: 3860, C: 4640, B: 5560, A: 6680, S: 8020 },
  { D: 9630, C: 11560, B: 13870, A: 16650, S: 20000 },
];

// Excedente: +1% na ação de energia a cada 5% completos do teto, até +50%.
export const EXCEDENTE_DEGRAU_PERCENTUAL = 5;
export const EXCEDENTE_BONUS_POR_DEGRAU = 1;
export const EXCEDENTE_BONUS_MAX = 50;

// Quanto do custo em PM cada categoria paga, em %. Só consulta: nenhuma conta usa.
export const CUSTO_REAL_PM: Record<CategoriaEnergia, number> = { D: 100, C: 90, B: 80, A: 70, S: 60 };

// Dano mágico com 100% do PM, em %, por nível energético (0 a 5). Só consulta.
export const FATOR_NIVEL = [800, 1200, 1600, 2000, 2400, 2800] as const;

// Recuperação de PM fora de batalha, em % do PM Total (Códice, capítulo 6). Só
// consulta. Por turno: porNivel × nível energético + dado de VON + dado de INT.
export const RECUPERACAO_PM_DADO: Record<Dado, number> = {
  D4: 0.5,
  D6: 1,
  D8: 1.5,
  D10: 2,
  D12: 2.5,
  D20: 4,
  D100: 10,
};
export const RECUPERACAO_PM = {
  porNivel: 2.5,
  turnosDeEspera: 2,
  descansoCurto: 25,
  turnosDescansoCurto: 4,
  sessoesParaTudo: 2,
} as const;

// Bônus de afinidade do vínculo (regra do mestre, 26/12/2026), em %: a cada dois
// níveis de afinidade, dano em habilidade conjunta e, em combate juntos, os
// multiplicadores de dano e de defesa. O app mostra; nenhuma conta usa.
export const AFINIDADE_MAX = 10;
export const AFINIDADE_A_CADA = 2;
export const AFINIDADE_DANO = 1.5;
export const AFINIDADE_MULTIPLICADOR = 2;

// Divisão de status: o maior valor da porcentagem do vínculo. O banco repete.
export const DIVISAO_MAX = 100;

// Bônus de Sorte: D6 rolado na criação (0 = sem bônus).
export const BONUS_SORTE_MAX = 6;

export const ACOES_RAPIDAS_A_CADA = 200;
export const ACOES_RAPIDAS_MAX = 5;
export const HP_CON_POR_DEGRAU = 500;

// Tetos das reduções, em décimos (60% = 600). Cada classe só tem teto na sua:
// a redução mágica da Física e a física da Mágica não têm (Códice 4.2).
export const TETO_REDUCAO = {
  fisico: { reducao_fisica: 600 },
  magico: { reducao_magica: 400 },
} as const;

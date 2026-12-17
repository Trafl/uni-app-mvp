export const CODIGOS_ATRIBUTO = ['FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR'] as const;

export type CodigoAtributo = (typeof CODIGOS_ATRIBUTO)[number];

export const DADOS = ['D4', 'D6', 'D8', 'D10', 'D12', 'D20', 'D100'] as const;

export type Dado = (typeof DADOS)[number];

export function comoDado(valor: string): Dado | null {
  const normalizado = valor.trim().toUpperCase();
  return (DADOS as readonly string[]).includes(normalizado) ? (normalizado as Dado) : null;
}

// Multiplicador em centésimos (D4 = 130 -> x1,30).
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
// origem externa que envolve o corpo, ação puramente mágica.
export const CUSTOS_ESTAMINA = [50, 70, 45, 0] as const;

export const NIVEL_MAESTRIA_MAX = 5;
export const MAESTRIAS_POR_ATRIBUTO_MAX = 5;

// Níveis de reset do Códice (150, 300, ..., 999).
export const NIVEIS_RESET = [150, 300, 450, 600, 750, 900, 999] as const;

export const HP_POR_NIVEL = { fisico: 200, magico: 75 } as const;
export const ESTAMINA_POR_NIVEL = { fisico: 50, magico: 40 } as const;
export const HP_POR_RESET = 1000;
export const ESTAMINA_POR_RESET = 500;
export const PM_POR_NIVEL_MAGICO = 4;

// Taxas por 100 pontos, em centésimos da unidade de saída.
export const CARGA_POR_100 = 75 * 100;
export const VELOCIDADE_POR_100 = 4 * 100;
export const REDUCAO_FISICA_POR_100 = 3 * 100;
export const REDUCAO_MAGICA_POR_100 = 4 * 100;

export const ACOES_RAPIDAS_A_CADA = 200;
export const ACOES_RAPIDAS_MAX = 5;
export const HP_CON_A_CADA = 100;
export const HP_CON_POR_DEGRAU = 500;

// Percentuais são guardados em décimos: 80% = 800.
export const TETO_PERCENTUAL = 800;

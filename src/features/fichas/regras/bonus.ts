export const CAMPOS_BONUS = [
  'hp',
  'estamina',
  'pm',
  'carga',
  'velocidade',
  'reducao_fisica',
  'reducao_magica',
  'acoes_rapidas',
  'acoes_turno',
] as const;

export type CampoBonus = (typeof CAMPOS_BONUS)[number];

export type BonusItem = {
  valor: number;
  nota?: string;
};

export type BonusAplicado = {
  calculado: number | null;
  bonus: number;
  total: number | null;
};

export type OpcoesBonus = {
  // Teto aplicado ao total (calculado + bônus). Usado nos percentuais (80%).
  tetoTotal?: number;
  // Teto aplicado só ao calculado, antes de somar o bônus.
  tetoCalculado?: number;
};

export function aplicarBonus(
  _campo: CampoBonus,
  calculado: number | null,
  bonus: readonly BonusItem[],
  opcoes: OpcoesBonus = {},
): BonusAplicado {
  const soma = bonus.reduce((total, b) => total + b.valor, 0);
  if (calculado === null) {
    return { calculado: null, bonus: soma, total: null };
  }
  let base = calculado;
  if (opcoes.tetoCalculado !== undefined) {
    base = Math.min(base, opcoes.tetoCalculado);
  }
  let total = base + soma;
  if (opcoes.tetoTotal !== undefined) {
    total = Math.min(total, opcoes.tetoTotal);
  }
  return { calculado, bonus: soma, total };
}

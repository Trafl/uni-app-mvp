// Ajuste rápido do cabeçalho da ficha (spec de interface 5.1).
// Vida e PM ficam entre 0 e o máximo. Estamina pode ficar negativa, mas não passa do máximo.
// Valor atual nulo significa "no máximo" (ficha_sistema).

export type RecursoAjuste = 'hp' | 'estamina' | 'pm';

export const RECURSOS = ['hp', 'estamina', 'pm'] as const;

export const ROTULO_RECURSO: Record<RecursoAjuste, string> = { hp: 'Vida', estamina: 'Estamina', pm: 'PM' };

/** Ícone em pixel de cada recurso; o PM tem o azul próprio (F16.4). */
export const ICONE_RECURSO = {
  hp: { nome: 'vida', familia: 'vida' },
  estamina: { nome: 'estamina', familia: 'sol' },
  pm: { nome: 'pm', familia: 'pm' },
} as const;

export const CAMPO_RECURSO = {
  hp: 'hp_atual',
  estamina: 'estamina_atual',
  pm: 'pm_atual',
} as const satisfies Record<RecursoAjuste, string>;

export type EntradaAjuste = {
  recurso: RecursoAjuste;
  /** Valor atual gravado; nulo = no máximo. */
  atual: number | null;
  maximo: number;
  /** Texto digitado no campo. */
  valor: string;
  operacao: 'mais' | 'menos';
};

/** Valor digitado como inteiro positivo, ou nulo quando vazio, zero ou inválido. */
export function lerValorAjuste(texto: string): number | null {
  const t = texto.trim();
  if (!/^-?\d+$/.test(t)) return null;
  const n = Math.abs(Number.parseInt(t, 10));
  return n === 0 ? null : n;
}

/**
 * Novo valor atual, ou nulo quando o ajuste não muda nada (campo vazio ou zero,
 * ou o recurso já está no limite). Um valor gravado acima do máximo (o máximo
 * caiu depois) aparece no máximo, e o ajuste parte dali (spec 5.11).
 */
export function aplicarAjuste({ recurso, atual, maximo, valor, operacao }: EntradaAjuste): number | null {
  const quantia = lerValorAjuste(valor);
  if (quantia === null) return null;
  const base = Math.min(atual ?? maximo, maximo);

  let novo: number;
  if (operacao === 'mais') {
    novo = base >= maximo ? base : Math.min(maximo, base + quantia);
  } else if (recurso === 'estamina') {
    novo = base - quantia;
  } else {
    novo = base <= 0 ? base : Math.max(0, base - quantia);
  }
  return novo === base ? null : novo;
}

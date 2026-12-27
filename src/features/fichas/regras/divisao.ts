import type { ParcelaOrigem } from './origens';
import { AFINIDADE_A_CADA, AFINIDADE_DANO, AFINIDADE_MULTIPLICADOR, type CodigoAtributo } from './tabelas';
import type { AtributoEntrada } from './tipos';

// Divisão de status e bônus de afinidade dos familiares (F17.10, spec 5.14).

export const RECURSOS_DIVISAO = ['hp', 'estamina', 'pm'] as const;
export type RecursoDivisao = (typeof RECURSOS_DIVISAO)[number];
export type AlvoDivisao = CodigoAtributo | RecursoDivisao;

/** Uma parte que a ficha recebe de um vínculo. A porcentagem já vem feita do banco. */
export type Recebido = {
  alvo: AlvoDivisao;
  quantia: number;
  // Nulos quando quem olha não conhece o vínculo.
  deId: string | null;
  nome: string | null;
};

/** Soma o que foi recebido em cada atributo. Vida, Estamina e PM não entram aqui. */
export function somarRecebidos(
  atributos: readonly AtributoEntrada[],
  recebidos: readonly Recebido[],
): AtributoEntrada[] {
  return atributos.map((a) => {
    const soma = recebidos.filter((r) => r.alvo === a.codigo).reduce((total, r) => total + r.quantia, 0);
    return a.pontosOverride === undefined
      ? { ...a, valor: a.valor + soma }
      : { ...a, pontosOverride: a.pontosOverride + soma };
  });
}

export function parcelasRecebidas(recebidos: readonly Recebido[], alvo: string): ParcelaOrigem[] {
  return recebidos
    .filter((r) => r.alvo === alvo && r.quantia !== 0)
    .map((r) => ({ tipo: 'familiar', nome: r.nome, quantia: r.quantia, ...(r.deId ? { deId: r.deId } : {}) }));
}

/** O que foi recebido, separado por quem deu. Sem o nome, fica tudo junto. */
export function recebidosPorDoador(recebidos: readonly Recebido[]): Recebido[][] {
  const grupos = new Map<string | null, Recebido[]>();
  for (const r of recebidos) grupos.set(r.deId, [...(grupos.get(r.deId) ?? []), r]);
  return [...grupos.values()];
}

export type BonusAfinidade = { dano: number; multiplicador: number };

/** Bônus de afinidade, em %. Nulo quando a afinidade ainda não dá nenhum. */
export function bonusAfinidade(afinidade: number): BonusAfinidade | null {
  const degraus = Math.floor(afinidade / AFINIDADE_A_CADA);
  return degraus > 0
    ? { dano: AFINIDADE_DANO * degraus, multiplicador: AFINIDADE_MULTIPLICADOR * degraus }
    : null;
}

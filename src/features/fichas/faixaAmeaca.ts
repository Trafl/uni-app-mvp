// Faixas do nível de ameaça (F14.3). A fórmula não muda: o banco devolve um
// valor de -1 a 1 comparando com o PC de referência (spec 5.8), e aqui ele
// vira uma de cinco faixas com nome e de 1 a 5 caveiras para o brasão.

export type ChaveFaixaAmeaca = 'inofensivo' | 'fraco' | 'equilibrado' | 'perigoso' | 'letal';

export type FaixaAmeaca = {
  chave: ChaveFaixaAmeaca;
  nome: string;
  caveiras: 1 | 2 | 3 | 4 | 5;
};

export const FAIXAS_AMEACA: readonly FaixaAmeaca[] = [
  { chave: 'inofensivo', nome: 'Inofensivo', caveiras: 1 },
  { chave: 'fraco', nome: 'Fraco', caveiras: 2 },
  { chave: 'equilibrado', nome: 'Equilibrado', caveiras: 3 },
  { chave: 'perigoso', nome: 'Perigoso', caveiras: 4 },
  { chave: 'letal', nome: 'Letal', caveiras: 5 },
];

// Limites entre as faixas, em valor do banco (-1 a 1).
export const LIMITES_AMEACA = [-0.5, -0.15, 0.25, 0.6] as const;

// Fator extremo de uma mesa nova (configuracao_mesa, spec 5.8).
export const FATOR_EXTREMO_PADRAO = 3;

// Limites: até -0,5 Inofensivo; até -0,15 (exclusive) Fraco; até 0,25
// (exclusive) Equilibrado; até 0,6 Perigoso; acima de 0,6 Letal.
export function faixaParaNivelAmeaca(nivel: number | null): FaixaAmeaca | null {
  if (nivel === null || !Number.isFinite(nivel)) return null;
  if (nivel <= LIMITES_AMEACA[0]) return FAIXAS_AMEACA[0];
  if (nivel < LIMITES_AMEACA[1]) return FAIXAS_AMEACA[1];
  if (nivel < LIMITES_AMEACA[2]) return FAIXAS_AMEACA[2];
  if (nivel <= LIMITES_AMEACA[3]) return FAIXAS_AMEACA[3];
  return FAIXAS_AMEACA[4];
}

export function rotuloAmeaca(faixa: FaixaAmeaca): string {
  return `Ameaça: ${faixa.nome} (${faixa.caveiras} de 5)`;
}

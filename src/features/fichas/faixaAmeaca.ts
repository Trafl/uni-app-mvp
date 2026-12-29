// Níveis de ameaça (F16.13, spec 5.8). O banco compara o Poder total com o do PC de
// referência e devolve o nível, de 1 a 7; aqui ele ganha nome, e a legenda ganha os números.

export type ChaveFaixaAmeaca =
  | 'inofensivo'
  | 'fraco'
  | 'equilibrado'
  | 'desafio'
  | 'perigoso'
  | 'letal'
  | 'deus';

export type FaixaAmeaca = {
  chave: ChaveFaixaAmeaca;
  nome: string;
  nivel: number;
  /** Menor porcentagem do poder da referência que já entra no nível. */
  minimo: number;
};

// Os mesmos limites da função nivel_ameaca, no banco. Em porcentagem, para a conta ser exata.
export const FAIXAS_AMEACA: readonly FaixaAmeaca[] = [
  { chave: 'inofensivo', nome: 'Inofensivo', nivel: 1, minimo: 0 },
  { chave: 'fraco', nome: 'Fraco', nivel: 2, minimo: 50 },
  { chave: 'equilibrado', nome: 'Equilibrado', nivel: 3, minimo: 80 },
  { chave: 'desafio', nome: 'Desafio', nivel: 4, minimo: 125 },
  { chave: 'perigoso', nome: 'Perigoso', nivel: 5, minimo: 200 },
  { chave: 'letal', nome: 'Letal', nivel: 6, minimo: 300 },
  { chave: 'deus', nome: 'Deus', nivel: 7, minimo: 500 },
];

export function faixaParaNivelAmeaca(nivel: number | null): FaixaAmeaca | null {
  return FAIXAS_AMEACA.find((faixa) => faixa.nivel === nivel) ?? null;
}

export function rotuloAmeaca(faixa: FaixaAmeaca): string {
  return `Ameaça: ${faixa.nome} (${faixa.nivel} de ${FAIXAS_AMEACA.length})`;
}

const numero = (valor: number) => valor.toLocaleString('pt-BR');

/** O nível em palavras, como "De 2 a 3 vezes o seu poder". O mestre compara com a referência. */
export function faixaEmPalavras({ nivel, minimo }: FaixaAmeaca, mestre = false): string {
  const poder = mestre ? 'o poder da referência' : 'o seu poder';
  const proximo = FAIXAS_AMEACA[nivel]?.minimo;
  if (proximo === undefined) return `${numero(minimo / 100)} vezes ${poder} ou mais`;
  if (minimo === 0) return `Menos da metade d${poder}`;
  if (proximo <= 100) return `De ${minimo}% a ${proximo}% d${poder}`;
  if (minimo < 100) return `Quase o mesmo poder que o ${mestre ? 'da referência' : 'seu'}`;
  return `De ${numero(minimo / 100)} a ${numero(proximo / 100)} vezes ${poder}`;
}

/** O nível em Poder total, a partir do Poder total da referência. */
export function faixaEmNumeros({ nivel, minimo }: FaixaAmeaca, poderReferencia: number): string {
  const entrada = (porcentagem: number) => Math.ceil((poderReferencia * porcentagem) / 100);
  const proximo = FAIXAS_AMEACA[nivel]?.minimo;
  if (proximo === undefined) return `${numero(entrada(minimo))} ou mais`;
  if (minimo === 0) return `abaixo de ${numero(entrada(proximo))}`;
  const [de, ate] = [entrada(minimo), entrada(proximo) - 1];
  // Com pouquíssimo poder, nenhum número inteiro cai em alguns níveis.
  if (ate < de) return '—';
  return ate === de ? numero(de) : `${numero(de)} a ${numero(ate)}`;
}

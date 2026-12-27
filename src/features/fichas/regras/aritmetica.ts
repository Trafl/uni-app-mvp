import { CENTENA } from './tabelas';

// Arredondamento meio para cima com conta em inteiros.
// Retorna round(numerador / denominador * 10^casas), escalado por 10^casas.
export function meioParaCima(numerador: number, denominador: number, casas: number): number {
  if (denominador === 0) {
    throw new Error('denominador não pode ser zero');
  }
  const fator = 10 ** casas;
  const n = numerador * fator;
  return Math.floor((2 * n + denominador) / (2 * denominador));
}

// Centenas fechadas: 99 pontos não dão nada, 435 dão 4. Negativo conta como zero.
export function centenas(pontos: number): number {
  return Math.max(0, Math.floor(pontos / CENTENA));
}

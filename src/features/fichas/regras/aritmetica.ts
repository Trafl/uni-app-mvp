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

// pontos / 100 * (taxaCentesimos / 100), com `casas` decimais, meio para cima.
// Ex.: taxaCentesimos = 300 representa 3% (ou 3 unidades) por 100 pontos.
export function porCem(pontos: number, taxaCentesimos: number, casas: number): number {
  return meioParaCima(pontos * taxaCentesimos, 100 * 100, casas);
}

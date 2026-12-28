// Galáxia da energia (F16.1, pedido do dono de 20/12/2026): a categoria da
// energia desenha, por trás das órbitas, uma galáxia cada vez mais completa,
// e a polaridade muda as cores e o sentido do giro.

export type EstagioGalaxia = 0 | 1 | 2 | 3 | 4;
export type PolaridadeGalaxia = 'neutra' | 'positiva' | 'negativa';

const ESTAGIO_POR_CATEGORIA: Record<string, EstagioGalaxia> = { D: 0, C: 1, B: 2, A: 3, S: 4 };

// D = só órbitas; C = núcleo aceso; B = braços em espiral; A = braços cheios e
// poeira; S = galáxia inteira com halo. Valor fora da lista vira 0.
export function estagioGalaxia(categoria: string | null | undefined): EstagioGalaxia {
  return ESTAGIO_POR_CATEGORIA[(categoria ?? '').trim()] ?? 0;
}

// O campo Polaridade é texto livre: "Positiva", "+", "negativa", "-" etc.
export function polaridadeGalaxia(texto: string | null | undefined): PolaridadeGalaxia {
  const limpo = (texto ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (limpo.startsWith('posit') || limpo.startsWith('+')) return 'positiva';
  if (limpo.startsWith('negat') || limpo.startsWith('-') || limpo.startsWith('\u2212')) return 'negativa';
  return 'neutra';
}

// Planeta que acabou de entrar (F16.5): só os das órbitas acesas na última
// subida de nível. Ao abrir a ficha ou descer o nível, nenhum é novo.
export function planetaNovo(orbita: number, acesasAntes: number, acesasAgora: number): boolean {
  return orbita >= acesasAntes && orbita < acesasAgora;
}

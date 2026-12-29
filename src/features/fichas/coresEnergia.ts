// Cores de energia do PC (F16.11) e do familiar (F17.10): três cores escolhidas (núcleo, braços e
// brilho) viram as sete variáveis da galáxia (Energia.css). O código guardado é
// o que a pessoa escolheu; clarear a cor escura é só do desenho.
import type { CSSProperties } from 'react';
import { contraste } from '../../ui/contraste';
import { TOKENS_COR } from '../../ui/tokens';
import type { FichaSistema } from './calculo';
import type { PolaridadeGalaxia } from './galaxia';

export type ParteEnergia = 'nucleo' | 'bracos' | 'brilho';
export type CoresEnergia = Record<ParteEnergia, string>;
export type CamposCores = Pick<FichaSistema, 'cor_nucleo' | 'cor_bracos' | 'cor_brilho'>;

export const PARTES_ENERGIA: ReadonlyArray<{ parte: ParteEnergia; rotulo: string; daParte: string }> = [
  { parte: 'nucleo', rotulo: 'Núcleo', daParte: 'do núcleo' },
  { parte: 'bracos', rotulo: 'Braços', daParte: 'dos braços' },
  { parte: 'brilho', rotulo: 'Brilho', daParte: 'do brilho' },
];

/** Atalhos do modelo aprovado (design/modelos/energia.html). `amostra` é a cor da bolinha. */
export const ATALHOS_CORES: ReadonlyArray<{ nome: string; amostra: string; cores: CoresEnergia }> = [
  {
    nome: 'Sol',
    amostra: TOKENS_COR['sol-500'],
    cores: { nucleo: TOKENS_COR['sol-300'], bracos: TOKENS_COR['sol-500'], brilho: '#FFE7A8' },
  },
  {
    nome: 'Lua',
    amostra: TOKENS_COR['lua-500'],
    cores: { nucleo: TOKENS_COR['lua-300'], bracos: TOKENS_COR['lua-500'], brilho: '#E6DDFF' },
  },
  {
    nome: 'Vida',
    amostra: TOKENS_COR.vida,
    cores: { nucleo: TOKENS_COR.vida, bracos: TOKENS_COR['lua-500'], brilho: TOKENS_COR['sol-300'] },
  },
  {
    nome: 'Mar',
    amostra: TOKENS_COR.pm,
    cores: { nucleo: '#7BD389', bracos: TOKENS_COR.pm, brilho: TOKENS_COR.texto },
  },
];

/**
 * O que os seletores mostram enquanto não há cor escolhida: as cores principais
 * da galáxia que está na tela, que sem cores próprias depende da polaridade.
 */
export const CORES_DE_PARTIDA: Record<PolaridadeGalaxia, CoresEnergia> = {
  neutra: { nucleo: TOKENS_COR['sol-500'], bracos: TOKENS_COR['lua-500'], brilho: TOKENS_COR['lua-300'] },
  positiva: { nucleo: TOKENS_COR['sol-300'], bracos: TOKENS_COR['sol-500'], brilho: TOKENS_COR['sol-300'] },
  negativa: { nucleo: TOKENS_COR['lua-500'], bracos: TOKENS_COR['lua-500'], brilho: TOKENS_COR['lua-500'] },
};

/** Nulo = sem cores próprias. Se só parte estiver gravada, o resto usa a cor de hoje. */
export function lerCores(campos: Partial<CamposCores>): CoresEnergia | null {
  const { cor_nucleo, cor_bracos, cor_brilho } = campos;
  if (!cor_nucleo && !cor_bracos && !cor_brilho) return null;
  const partida = CORES_DE_PARTIDA.neutra;
  return {
    nucleo: cor_nucleo ?? partida.nucleo,
    bracos: cor_bracos ?? partida.bracos,
    brilho: cor_brilho ?? partida.brilho,
  };
}

export function gravarCores(cores: CoresEnergia | null): CamposCores {
  return {
    cor_nucleo: cores?.nucleo ?? null,
    cor_bracos: cores?.bracos ?? null,
    cor_brilho: cores?.brilho ?? null,
  };
}

export function mesmasCores(a: CoresEnergia | null, b: CoresEnergia | null): boolean {
  if (!a || !b) return a === b;
  return PARTES_ENERGIA.every(({ parte }) => a[parte].toLowerCase() === b[parte].toLowerCase());
}

type Rgb = readonly [number, number, number];

const paraRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
const paraHex = (rgb: Rgb) =>
  '#' + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');

/** Mistura duas cores: `parte` é o quanto fica da primeira (0 a 1). */
function misturar(a: string, b: string, parte: number): string {
  const [x, y] = [paraRgb(a), paraRgb(b)];
  return paraHex([0, 1, 2].map((i) => x[i] * parte + y[i] * (1 - parte)) as unknown as Rgb);
}

/**
 * Contraste mínimo sobre o fundo do painel. Fica acima dos 3:1 da spec para
 * componentes porque a galáxia ainda pinta com transparência: a 3:1, a categoria
 * C quase some. É o nível do roxo da galáxia negativa (lua-500), a mais escura
 * que o app já desenhava.
 */
const FUNDO = TOKENS_COR['noite-900'];
export const CONTRASTE_MINIMO = 4.4;
const visivel = (hex: string) => contraste(hex, FUNDO) >= CONTRASTE_MINIMO;

/**
 * Cor escura demais some no fundo. Sobe o brilho só até dar para ver, sem trocar
 * o tom: primeiro até a versão viva da cor e, se não bastar (azul puro), dali em
 * direção ao branco. A cor que já aparece volta igual.
 */
export function clarearParaDesenho(hex: string): string {
  if (visivel(hex)) return hex;
  // A pitada de cinza evita que um quase preto vire uma cor berrante.
  const base = paraRgb(hex).map((v) => v + 4) as unknown as Rgb;
  const fator = 255 / Math.max(...base);
  const viva = paraHex(base.map((v) => v * fator) as unknown as Rgb);
  const [de, ate] = visivel(viva) ? [hex, viva] : [viva, '#ffffff'];
  const PASSOS = 64;
  for (let passo = 1; passo < PASSOS; passo++) {
    const cor = misturar(ate, de, passo / PASSOS);
    if (visivel(cor)) return cor;
  }
  return ate;
}

/** Partes cuja cor o desenho clareia. */
export function partesClareadas(cores: CoresEnergia): string[] {
  return PARTES_ENERGIA.filter(({ parte }) => !visivel(cores[parte])).map(({ daParte }) => daParte);
}

/** As sete variáveis da galáxia. Os tons do meio são os do modelo aprovado. */
export function variaveisGalaxia(cores: CoresEnergia): CSSProperties {
  const nucleo = clarearParaDesenho(cores.nucleo);
  const bracos = clarearParaDesenho(cores.bracos);
  const brilho = clarearParaDesenho(cores.brilho);
  const claro = '#ffffff';
  return {
    '--galaxia-centro': misturar(nucleo, claro, 0.4),
    '--galaxia-meio': nucleo,
    '--galaxia-borda': bracos,
    '--galaxia-ponta': misturar(bracos, claro, 0.55),
    '--galaxia-halo': brilho,
    '--galaxia-estrela-b': misturar(brilho, claro, 0.55),
    '--galaxia-estrela-c': brilho,
  } as CSSProperties;
}

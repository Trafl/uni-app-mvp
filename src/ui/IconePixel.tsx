import type { CSSProperties } from 'react';
import { PIXEL_ARTE, type NomePixelArte } from './pixelArte';
import './pixel.css';

type Props = {
  nome: NomePixelArte;
  tamanho?: number;
  familia?: 'sol' | 'lua' | 'vida' | 'pm' | 'osso';
  // Sem título, o ícone é decorativo (aria-hidden). Com título, vira imagem com nome.
  titulo?: string;
};

export function IconePixel({ nome, tamanho = 24, familia = 'sol', titulo }: Props) {
  const arte = PIXEL_ARTE[nome];
  const estilo: CSSProperties = { width: tamanho, height: tamanho };

  return (
    <svg
      className={`icone-pixel icone-pixel--${familia}`}
      style={estilo}
      viewBox={`0 0 ${arte.grade} ${arte.grade}`}
      shapeRendering="crispEdges"
      role={titulo ? 'img' : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
      focusable="false"
    >
      <path className="icone-pixel__contorno" d={arte.camadas.o} />
      <path className="icone-pixel__base" d={arte.camadas.b} />
      <path className="icone-pixel__sombra" d={arte.camadas.s} />
      <path className="icone-pixel__luz" d={arte.camadas.h} />
    </svg>
  );
}

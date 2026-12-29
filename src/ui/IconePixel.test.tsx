import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { IconePixel } from './IconePixel';
import { PIXEL_ARTE, type NomePixelArte } from './pixelArte';

// UI.1, "Pronto quando": ícones e emblemas renderizam em 96, 48 e 24 px.
const NOMES = Object.keys(PIXEL_ARTE) as NomePixelArte[];
const TAMANHOS = [96, 48, 24];

describe('IconePixel', () => {
  it('tem os 26 ícones e os 2 emblemas aprovados', () => {
    expect(NOMES).toHaveLength(28);
    expect(PIXEL_ARTE.sol.grade).toBe(48);
    expect(PIXEL_ARTE.lua.grade).toBe(48);
  });

  for (const nome of NOMES) {
    it(`${nome} renderiza em 96, 48 e 24 px`, () => {
      const arte = PIXEL_ARTE[nome];
      // O contorno é obrigatório; as outras camadas podem faltar em desenhos simples.
      // Só a estrela polar não tem: o modelo aprovado a mostra chapada, para brilhar (F18.3).
      if (nome !== 'estrela-polar') expect(arte.camadas.o.length, `${nome}: sem contorno`).toBeGreaterThan(0);
      for (const tamanho of TAMANHOS) {
        const html = renderToStaticMarkup(<IconePixel nome={nome} tamanho={tamanho} />);
        expect(html).toContain(`width:${tamanho}px;height:${tamanho}px`);
        expect(html).toContain(`viewBox="0 0 ${arte.grade} ${arte.grade}"`);
        expect(html).toContain('shape-rendering="crispEdges"');
        expect(html.match(/<path /g)).toHaveLength(4);
      }
    });
  }

  it('sem título é decorativo; com título vira imagem com nome', () => {
    expect(renderToStaticMarkup(<IconePixel nome="vida" />)).toContain('aria-hidden="true"');
    const comTitulo = renderToStaticMarkup(<IconePixel nome="vida" titulo="Vida" />);
    expect(comTitulo).toContain('role="img"');
    expect(comTitulo).toContain('aria-label="Vida"');
    expect(comTitulo).not.toContain('aria-hidden');
  });
});

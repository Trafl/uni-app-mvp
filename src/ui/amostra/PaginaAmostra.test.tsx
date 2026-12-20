import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PIXEL_ARTE, type NomePixelArte } from '../pixelArte';
import { TOKENS_COR } from '../tokens';
import { PaginaAmostra } from './PaginaAmostra';

// UI.2, "Pronto quando": a página de amostra mostra tokens, emblemas e ícones.
describe('PaginaAmostra', () => {
  const html = renderToStaticMarkup(<PaginaAmostra />);

  it('mostra todos os tokens de cor', () => {
    for (const nome of Object.keys(TOKENS_COR)) {
      expect(html).toContain(`data-token="${nome}"`);
    }
  });

  it('mostra cada ícone nas três famílias e cada emblema em 96, 48 e 24 px', () => {
    for (const nome of Object.keys(PIXEL_ARTE) as NomePixelArte[]) {
      const vezes = nome === 'sol' || nome === 'lua' ? 1 : 3;
      for (const tamanho of [96, 48, 24]) {
        const marca = `data-icone="${nome}" data-tamanho="${tamanho}"`;
        expect(html.split(marca).length - 1, `${nome} em ${tamanho}`).toBe(vezes);
      }
    }
  });

  it('todos os pares de contraste passam', () => {
    expect(html).not.toContain(' falha<');
    expect(html).toContain(' passa<');
  });
});

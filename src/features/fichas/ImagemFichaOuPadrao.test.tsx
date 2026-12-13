import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ImagemFichaVisual } from './ImagemFichaOuPadrao';

describe('ImagemFichaVisual', () => {
  it('mostra a imagem padrão quando não há URL (imagem oculta ou ausente)', () => {
    const html = renderToStaticMarkup(<ImagemFichaVisual url={null} papel="retrato" />);
    expect(html).toContain('Imagem padrão da ficha');
    expect(html).not.toContain('<img');
  });

  it('mostra a imagem quando há URL visível', () => {
    const html = renderToStaticMarkup(
      <ImagemFichaVisual url="https://exemplo.com/retrato.png" papel="retrato" />,
    );
    expect(html).toContain('<img');
    expect(html).toContain('https://exemplo.com/retrato.png');
    expect(html).toContain('imagem-ficha--retrato');
  });

  it('aplica a classe de ícone pixelado para o papel icone', () => {
    const html = renderToStaticMarkup(
      <ImagemFichaVisual url="https://exemplo.com/ic.png" papel="icone" />,
    );
    expect(html).toContain('imagem-ficha--icone');
  });
});

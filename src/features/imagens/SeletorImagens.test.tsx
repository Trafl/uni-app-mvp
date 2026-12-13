import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ImagemSelecionadaPreview, SeletorImagens, type ImagemSelecionada } from './SeletorImagens';

describe('seletor de imagens', () => {
  it('renderiza abas, pesquisa, filtros e ordenação para o jogador', () => {
    const html = renderToStaticMarkup(
      <SeletorImagens
        email="jogador@example.com"
        papel="jogador"
        onFechar={vi.fn()}
        onSelecionar={vi.fn()}
      />,
    );

    expect(html).toContain('role="tablist"');
    expect(html).toContain('Biblioteca');
    expect(html).toContain('Minhas imagens');
    expect(html).toContain('Enviar nova');
    expect(html).toContain('Buscar por nome ou etiqueta');
    expect(html).toContain('Pixel art');
    expect(html).toContain('Mais usadas');
  });

  it('marca a miniatura selecionada como pixel art para renderização nítida', () => {
    const imagem: ImagemSelecionada = {
      id: 'pixel-1',
      nome: 'Goblin',
      etiquetas: ['personagem'],
      tipo: 'pixel_art',
      url: 'https://exemplo.invalid/imagem',
    };
    const html = renderToStaticMarkup(<ImagemSelecionadaPreview imagem={imagem} />);

    expect(html).toContain('seletor-imagens__selecionada--pixel-art');
    expect(html).toContain('alt="Goblin"');
  });
});

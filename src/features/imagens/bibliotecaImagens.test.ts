import { describe, expect, it } from 'vitest';
import {
  filtrarImagensBiblioteca,
  filtrarImagensDaAba,
  filtrarImagensPorEtiquetaENome,
  type ImagemBiblioteca,
} from './bibliotecaImagens';

const imagens: ImagemBiblioteca[] = [
  {
    id: 'compartilhada',
    bucket_id: 'midias',
    caminho_storage: 'midias/compartilhada.webp',
    caminho_miniatura: 'midias/miniaturas/compartilhada.webp',
    largura: 128,
    altura: 128,
    nome: 'Goblin',
    etiquetas: ['personagem', 'pixel art'],
    tipo: 'pixel_art',
    pixel_art_compartilhada: true,
    enviado_por: 'jogador1@example.com',
    enviado_em: '2026-12-10T00:00:00Z',
    usos: 3,
  },
  {
    id: 'propria',
    bucket_id: 'midias',
    caminho_storage: 'midias/propria.webp',
    caminho_miniatura: 'midias/miniaturas/propria.webp',
    largura: 1024,
    altura: 768,
    nome: 'Floresta',
    etiquetas: ['cenário'],
    tipo: 'ilustracao',
    pixel_art_compartilhada: false,
    enviado_por: 'jogador1@example.com',
    enviado_em: '2026-12-11T00:00:00Z',
    usos: 1,
  },
  {
    id: 'visivel',
    bucket_id: 'campanha',
    caminho_storage: 'midias/npc.webp',
    caminho_miniatura: null,
    largura: 800,
    altura: 600,
    nome: 'Rainha',
    etiquetas: ['personagem'],
    tipo: 'retrato',
    pixel_art_compartilhada: false,
    enviado_por: 'mestre@example.com',
    enviado_em: '2026-12-12T00:00:00Z',
    usos: 5,
  },
];

describe('biblioteca de imagens', () => {
  it('separa biblioteca compartilhada, imagens próprias e visão do mestre', () => {
    expect(filtrarImagensDaAba(imagens, 'biblioteca', 'jogador', 'jogador1@example.com')
      .map((imagem) => imagem.id)).toEqual(['compartilhada']);
    expect(filtrarImagensDaAba(imagens, 'minhas', 'jogador', 'jogador1@example.com')
      .map((imagem) => imagem.id)).toEqual(['compartilhada', 'propria', 'visivel']);
    expect(filtrarImagensDaAba(imagens, 'biblioteca', 'mestre', 'mestre@example.com'))
      .toHaveLength(3);
    expect(filtrarImagensDaAba(imagens, 'minhas', 'mestre', 'mestre@example.com')
      .map((imagem) => imagem.id)).toEqual(['visivel']);
  });

  it('busca por nome ou etiqueta sem diferenciar acentos e filtra pelo tipo', () => {
    expect(filtrarImagensBiblioteca(imagens, 'CENARIO', 'ilustracao', 'recentes')
      .map((imagem) => imagem.id)).toEqual(['propria']);
    expect(filtrarImagensBiblioteca(imagens, 'personágem', 'todos', 'recentes')
      .map((imagem) => imagem.id)).toEqual(['visivel', 'compartilhada']);
  });

  it('filtra por etiqueta e nome juntos, sem diferenciar acentos', () => {
    expect(filtrarImagensPorEtiquetaENome(imagens, 'personagem', 'gob')
      .map((imagem) => imagem.id)).toEqual(['compartilhada']);
    expect(filtrarImagensPorEtiquetaENome(imagens, 'cenario', '')
      .map((imagem) => imagem.id)).toEqual(['propria']);
    expect(filtrarImagensPorEtiquetaENome(imagens, '', 'rainha')
      .map((imagem) => imagem.id)).toEqual(['visivel']);
    expect(filtrarImagensPorEtiquetaENome(imagens, 'personagem', 'floresta'))
      .toEqual([]);
  });

  it('ordena pelas mais usadas e usa a data recente para desempatar', () => {
    expect(filtrarImagensBiblioteca(imagens, '', 'todos', 'mais_usadas')
      .map((imagem) => imagem.id)).toEqual(['visivel', 'compartilhada', 'propria']);
  });
});

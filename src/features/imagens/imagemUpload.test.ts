import { describe, expect, it } from 'vitest';
import { prepararDadosImagemParaEnvio, normalizarEtiquetas } from './imagemUpload';
import type { ImagemAjustada } from './ajustarImagem';

const imagemAjustada: ImagemAjustada = {
  blob: new Blob(['imagem processada'], { type: 'image/webp' }),
  largura: 128,
  altura: 64,
};

describe('dados do upload de imagem', () => {
  it('limpa e remove etiquetas repetidas sem diferenciar caixa', () => {
    expect(normalizarEtiquetas([' Cidade ', 'cidade', '', 'Floresta'])).toEqual(['Cidade', 'Floresta']);
  });

  it('não prepara envio sem nome, etiqueta ou imagem processada', () => {
    expect(prepararDadosImagemParaEnvio('', ['cidade'], imagemAjustada, false, 'ilustracao')).toEqual({
      ok: false,
      mensagem: 'Informe o nome da imagem.',
    });
    expect(prepararDadosImagemParaEnvio('Cidade', [], imagemAjustada, false, 'ilustracao')).toEqual({
      ok: false,
      mensagem: 'Adicione ao menos uma etiqueta.',
    });
    expect(prepararDadosImagemParaEnvio('Cidade', ['cidade'], null, false, 'ilustracao')).toEqual({
      ok: false,
      mensagem: 'Selecione uma imagem para enviar.',
    });
  });

  it('prepara somente o Blob ajustado, e compartilha pixel art na biblioteca', () => {
    const resultado = prepararDadosImagemParaEnvio(
      '  Elfo  ',
      [' personagem ', 'PERSONAGEM'],
      imagemAjustada,
      true,
      'retrato',
    );

    expect(resultado).toEqual({
      ok: true,
      dados: {
        ...imagemAjustada,
        bytes: imagemAjustada.blob.size,
        etiquetas: ['personagem'],
        nome: 'Elfo',
        pixel_art_compartilhada: true,
        tipo: 'pixel_art',
      },
    });
  });
});

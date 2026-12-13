import { describe, expect, it } from 'vitest';
import {
  formatarBytes,
  normalizarEtiquetas,
  prepararDadosImagemParaEnvio,
  TAMANHO_MAXIMO_IMAGEM_ORIGINAL,
  validarArquivoImagem,
} from './imagemUpload';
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

  describe('validação do arquivo original', () => {
    it.each(['image/jpeg', 'image/png', 'image/webp'])(
      'aceita %s no limite de 15 MB',
      (type) => {
        expect(validarArquivoImagem({ size: TAMANHO_MAXIMO_IMAGEM_ORIGINAL, type })).toEqual({ ok: true });
      },
    );

    it('informa quando o formato não é aceito', () => {
      expect(validarArquivoImagem({ size: 1024, type: 'image/gif' })).toEqual({
        ok: false,
        motivo: 'formato',
        mensagem: 'Formato não suportado. Envie uma imagem JPEG, PNG ou WebP.',
      });
    });

    it('informa quando o arquivo excede 15 MB', () => {
      expect(validarArquivoImagem({ size: TAMANHO_MAXIMO_IMAGEM_ORIGINAL + 1, type: 'image/jpeg' })).toEqual({
        ok: false,
        motivo: 'tamanho',
        mensagem: 'Arquivo muito grande. O limite do arquivo original é 15 MB.',
      });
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

describe('formatarBytes', () => {
  it('formata bytes, KB e MB', () => {
    expect(formatarBytes(500)).toBe('500 B');
    expect(formatarBytes(2048)).toBe('2,0 KB');
    expect(formatarBytes(5 * 1024 * 1024)).toBe('5,0 MB');
  });
});

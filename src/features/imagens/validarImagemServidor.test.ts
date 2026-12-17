import { describe, expect, it } from 'vitest';
import {
  DIMENSAO_MAXIMA_IMAGEM,
  DIMENSAO_MAXIMA_MINIATURA,
  TAMANHO_MAXIMO_IMAGEM_BYTES,
  TAMANHO_MAXIMO_MINIATURA_BYTES,
  validarMiniaturaRecebida,
  validarImagemRecebida,
} from '../../../supabase/functions/_shared/validarImagem';

function criarPng(largura: number, altura: number): Uint8Array {
  const bytes = new Uint8Array(58);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  bytes.set([0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52], 8);
  new DataView(bytes.buffer).setUint32(16, largura, false);
  new DataView(bytes.buffer).setUint32(20, altura, false);
  bytes.set([8, 6, 0, 0, 0], 24);
  bytes.set([0, 0, 0, 1, 0x49, 0x44, 0x41, 0x54, 0], 33);
  bytes.set([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44], 46);
  return bytes;
}

function criarWebp(largura: number, altura: number): Uint8Array {
  const bytes = new Uint8Array(44);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0);
  new DataView(bytes.buffer).setUint32(4, bytes.length - 8, true);
  bytes.set([0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x58], 8);
  new DataView(bytes.buffer).setUint32(16, 10, true);
  bytes[24] = (largura - 1) & 0xff;
  bytes[25] = ((largura - 1) >> 8) & 0xff;
  bytes[26] = ((largura - 1) >> 16) & 0xff;
  bytes[27] = (altura - 1) & 0xff;
  bytes[28] = ((altura - 1) >> 8) & 0xff;
  bytes[29] = ((altura - 1) >> 16) & 0xff;
  bytes.set([0x56, 0x50, 0x38, 0x4c], 30);
  new DataView(bytes.buffer).setUint32(34, 5, true);
  bytes[38] = 0x2f;
  bytes[39] = (largura - 1) & 0xff;
  bytes[40] = (((largura - 1) >> 8) & 0x3f) | (((altura - 1) & 0x03) << 6);
  bytes[41] = ((altura - 1) >> 2) & 0xff;
  bytes[42] = ((altura - 1) >> 10) & 0x0f;
  return bytes;
}

function criarJpeg(largura: number, altura: number): Uint8Array {
  return new Uint8Array([
    0xff, 0xd8,
    0xff, 0xc0, 0x00, 0x0b, 0x08,
    (altura >> 8) & 0xff, altura & 0xff,
    (largura >> 8) & 0xff, largura & 0xff,
    0x01, 0x01, 0x11, 0x00,
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
    0x00,
    0xff, 0xd9,
  ]);
}

describe('validador de imagem no servidor', () => {
  it('reconhece os formatos pelos bytes e extrai as dimensões', () => {
    expect(validarImagemRecebida('a.png', 'image/png', criarPng(640, 480))).toMatchObject({
      ok: true,
      imagem: { mimeType: 'image/png', largura: 640, altura: 480 },
    });
    expect(validarImagemRecebida('a.jpg', 'image/jpeg', criarJpeg(320, 240))).toMatchObject({
      ok: true,
      imagem: { mimeType: 'image/jpeg', largura: 320, altura: 240 },
    });
    expect(validarImagemRecebida('a.webp', 'image/webp', criarWebp(128, 64))).toMatchObject({
      ok: true,
      imagem: { mimeType: 'image/webp', largura: 128, altura: 64 },
    });
  });

  it('recusa PNG com nome e MIME de WebP', () => {
    expect(validarImagemRecebida('imagem.webp', 'image/webp', criarPng(100, 100))).toMatchObject({
      ok: false,
      motivo: 'formato',
      mensagem: 'O conteúdo da imagem não corresponde ao formato declarado.',
    });
  });

  it('recusa SVG e outros conteúdos sem assinatura raster aceita', () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    expect(validarImagemRecebida('imagem.svg', 'image/svg+xml', svg)).toMatchObject({
      ok: false,
      motivo: 'formato',
    });
  });

  it('recusa arquivos acima de 2 MB antes de confiar em seus cabeçalhos', () => {
    expect(validarImagemRecebida(
      'imagem.webp',
      'image/webp',
      new Uint8Array(TAMANHO_MAXIMO_IMAGEM_BYTES + 1),
    )).toMatchObject({ ok: false, motivo: 'tamanho' });
  });

  it('recusa dimensões acima do limite da tabela de mídias', () => {
    expect(validarImagemRecebida(
      'imagem.png',
      'image/png',
      criarPng(DIMENSAO_MAXIMA_IMAGEM + 1, 1),
    )).toMatchObject({ ok: false, motivo: 'dimensoes' });
  });

  it('aceita miniatura leve de até 160 px por lado', () => {
    expect(validarMiniaturaRecebida('miniatura.webp', 'image/webp', criarWebp(160, 80))).toMatchObject({
      ok: true,
      imagem: { largura: 160, altura: 80 },
    });
  });

  it('recusa miniaturas acima do limite de bytes ou dimensões', () => {
    expect(validarMiniaturaRecebida(
      'miniatura.webp',
      'image/webp',
      new Uint8Array(TAMANHO_MAXIMO_MINIATURA_BYTES + 1),
    )).toMatchObject({ ok: false, motivo: 'tamanho' });
    expect(validarMiniaturaRecebida(
      'miniatura.webp',
      'image/webp',
      criarWebp(DIMENSAO_MAXIMA_MINIATURA + 1, 1),
    )).toMatchObject({ ok: false, motivo: 'dimensoes' });
  });
});

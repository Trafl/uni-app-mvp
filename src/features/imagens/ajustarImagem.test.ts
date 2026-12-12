import { afterEach, describe, expect, it, vi } from 'vitest';
import { ajustarImagem, calcularDimensoesImagem } from './ajustarImagem';

function prepararAmbiente(largura: number, altura: number, tipoSaida: string) {
  const bitmap = { width: largura, height: altura, close: vi.fn() };
  const decodificar = vi.fn().mockResolvedValue(bitmap);
  const desenhar = vi.fn();
  const contexto = {
    drawImage: desenhar,
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'low',
  };
  const saida = new Blob(['imagem ajustada'], { type: tipoSaida });
  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => contexto),
    toBlob: vi.fn((callback: BlobCallback | null) => callback?.(saida)),
  };

  vi.stubGlobal('createImageBitmap', decodificar);
  vi.stubGlobal('document', { createElement: vi.fn(() => canvas) });

  return { bitmap, canvas, contexto, decodificar, desenhar, saida };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ajuste de imagens no navegador', () => {
  it('mantém a proporção e reduz o lado maior sem ampliar imagens pequenas', () => {
    expect(calcularDimensoesImagem(3840, 2160, 1600)).toEqual({ largura: 1600, altura: 900 });
    expect(calcularDimensoesImagem(1080, 1920, 128)).toEqual({ largura: 72, altura: 128 });
    expect(calcularDimensoesImagem(64, 32, 128)).toEqual({ largura: 64, altura: 32 });
  });

  it('gera WebP nas dimensões ajustadas e libera a imagem decodificada', async () => {
    const { bitmap, canvas, decodificar, desenhar, saida } = prepararAmbiente(3840, 2160, 'image/webp');
    const original = new Blob(['original'], { type: 'image/jpeg' });

    const resultado = await ajustarImagem(original, 1600, false);

    expect(decodificar).toHaveBeenCalledWith(original);
    expect(canvas.width).toBe(1600);
    expect(canvas.height).toBe(900);
    expect(desenhar).toHaveBeenCalledWith(bitmap, 0, 0, 1600, 900);
    expect(canvas.toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/webp');
    expect(resultado).toEqual({ blob: saida, largura: 1600, altura: 900 });
    expect(resultado.blob).not.toBe(original);
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it('aceita PNG para pixel art quando WebP não está disponível e desativa suavização', async () => {
    const { canvas, contexto, saida } = prepararAmbiente(64, 32, 'image/png');

    const resultado = await ajustarImagem(new Blob(['pixel art']), 128, true);

    expect(canvas.width).toBe(64);
    expect(canvas.height).toBe(32);
    expect(contexto.imageSmoothingEnabled).toBe(false);
    expect(resultado.blob).toBe(saida);
  });

  it('informa erro se WebP não estiver disponível para uma imagem comum', async () => {
    const { bitmap } = prepararAmbiente(64, 32, 'image/png');

    await expect(ajustarImagem(new Blob(['foto']), 1600, false)).rejects.toThrow(
      'O navegador não conseguiu converter a imagem para um formato aceito.',
    );
    expect(bitmap.close).toHaveBeenCalledOnce();
  });
});

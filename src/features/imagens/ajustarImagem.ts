export type DimensoesImagem = {
  largura: number;
  altura: number;
};

export type ImagemAjustada = DimensoesImagem & {
  blob: Blob;
};

export function calcularDimensoesImagem(
  larguraOriginal: number,
  alturaOriginal: number,
  ladoMaior: number,
): DimensoesImagem {
  if (
    !Number.isSafeInteger(larguraOriginal) ||
    larguraOriginal < 1 ||
    !Number.isSafeInteger(alturaOriginal) ||
    alturaOriginal < 1 ||
    !Number.isSafeInteger(ladoMaior) ||
    ladoMaior < 1
  ) {
    throw new Error('As dimensões da imagem e o limite devem ser inteiros positivos.');
  }

  const escala = Math.min(1, ladoMaior / Math.max(larguraOriginal, alturaOriginal));
  return {
    largura: Math.max(1, Math.round(larguraOriginal * escala)),
    altura: Math.max(1, Math.round(alturaOriginal * escala)),
  };
}

export async function ajustarImagem(
  arquivo: Blob,
  ladoMaior: number,
  pixelArt: boolean,
): Promise<ImagemAjustada> {
  const bitmap = await createImageBitmap(arquivo);

  try {
    const dimensoes = calcularDimensoesImagem(bitmap.width, bitmap.height, ladoMaior);
    const canvas = document.createElement('canvas');
    canvas.width = dimensoes.largura;
    canvas.height = dimensoes.altura;

    const contexto = canvas.getContext('2d');
    if (!contexto) throw new Error('Não foi possível preparar a imagem para ajuste.');

    contexto.imageSmoothingEnabled = !pixelArt;
    if (!pixelArt) contexto.imageSmoothingQuality = 'high';
    contexto.drawImage(bitmap, 0, 0, dimensoes.largura, dimensoes.altura);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((resultado) => {
        if (!resultado) {
          reject(new Error('O navegador não conseguiu gerar a imagem ajustada.'));
          return;
        }
        resolve(resultado);
      }, 'image/webp');
    });

    if (blob.type !== 'image/webp' && !(pixelArt && blob.type === 'image/png')) {
      throw new Error('O navegador não conseguiu converter a imagem para um formato aceito.');
    }

    return { ...dimensoes, blob };
  } finally {
    bitmap.close();
  }
}

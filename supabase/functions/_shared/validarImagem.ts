export const TAMANHO_MAXIMO_IMAGEM_BYTES = 2 * 1024 * 1024;
export const DIMENSAO_MAXIMA_IMAGEM = 1600;
export const TAMANHO_MAXIMO_MINIATURA_BYTES = 128 * 1024;
export const DIMENSAO_MAXIMA_MINIATURA = 160;

type FormatoImagem = {
  extensao: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  largura: number;
  altura: number;
};

export type ResultadoValidacaoImagem =
  | { ok: true; imagem: FormatoImagem; bytes: number }
  | { ok: false; motivo: 'formato' | 'tamanho' | 'dimensoes'; mensagem: string };

type Dimensoes = Pick<FormatoImagem, 'largura' | 'altura'>;

function texto(bytes: Uint8Array, inicio: number, tamanho: number): string {
  return String.fromCharCode(...bytes.subarray(inicio, inicio + tamanho));
}

function lerUint16BigEndian(bytes: Uint8Array, inicio: number): number {
  return (bytes[inicio] << 8) | bytes[inicio + 1];
}

function lerUint32BigEndian(bytes: Uint8Array, inicio: number): number {
  return bytes[inicio] * 0x1000000
    + (bytes[inicio + 1] << 16)
    + (bytes[inicio + 2] << 8)
    + bytes[inicio + 3];
}

function lerUint24LittleEndian(bytes: Uint8Array, inicio: number): number {
  return bytes[inicio] | (bytes[inicio + 1] << 8) | (bytes[inicio + 2] << 16);
}

function lerUint32LittleEndian(bytes: Uint8Array, inicio: number): number {
  return bytes[inicio]
    + (bytes[inicio + 1] << 8)
    + (bytes[inicio + 2] << 16)
    + bytes[inicio + 3] * 0x1000000;
}

function dimensoesPng(bytes: Uint8Array): Dimensoes | null {
  const assinatura = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 33 || assinatura.some((byte, indice) => bytes[indice] !== byte)) return null;

  const tamanhoHeader = lerUint32BigEndian(bytes, 8);
  if (tamanhoHeader !== 13 || texto(bytes, 12, 4) !== 'IHDR') return null;

  const largura = lerUint32BigEndian(bytes, 16);
  const altura = lerUint32BigEndian(bytes, 20);
  let offset = 33;
  let temDadosImagem = false;

  while (offset + 12 <= bytes.length) {
    const tamanho = lerUint32BigEndian(bytes, offset);
    const fimChunk = offset + tamanho + 12;
    if (fimChunk > bytes.length) return null;

    const nomeChunk = texto(bytes, offset + 4, 4);
    if (nomeChunk === 'IDAT' && tamanho > 0) temDadosImagem = true;
    if (nomeChunk === 'IEND') {
      if (tamanho !== 0 || !temDadosImagem || fimChunk !== bytes.length) return null;
      return { largura, altura };
    }

    offset = fimChunk;
  }

  return null;
}

function dimensoesJpeg(bytes: Uint8Array): Dimensoes | null {
  if (
    bytes.length < 12 ||
    bytes[0] !== 0xff ||
    bytes[1] !== 0xd8 ||
    bytes[bytes.length - 2] !== 0xff ||
    bytes[bytes.length - 1] !== 0xd9
  ) {
    return null;
  }

  const marcadoresSof = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
  let dimensoes: Dimensoes | null = null;
  let offset = 2;

  while (offset < bytes.length - 2) {
    if (bytes[offset] !== 0xff) return null;
    while (bytes[offset] === 0xff) offset += 1;
    if (offset >= bytes.length) return null;

    const marcador = bytes[offset];
    offset += 1;
    if (marcador === 0xd9 || marcador === 0x00) return null;
    if (marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd7)) continue;
    if (offset + 2 > bytes.length) return null;

    const tamanho = lerUint16BigEndian(bytes, offset);
    if (tamanho < 2 || offset + tamanho > bytes.length) return null;

    if (marcadoresSof.has(marcador)) {
      if (dimensoes || tamanho < 8) return null;
      dimensoes = {
        altura: lerUint16BigEndian(bytes, offset + 3),
        largura: lerUint16BigEndian(bytes, offset + 5),
      };
    }
    if (marcador === 0xda) {
      if (!dimensoes || tamanho < 6 || offset + tamanho >= bytes.length - 2) return null;
      return dimensoes;
    }

    offset += tamanho;
  }

  return null;
}

function dimensoesWebp(bytes: Uint8Array): Dimensoes | null {
  if (
    bytes.length < 30 ||
    texto(bytes, 0, 4) !== 'RIFF' ||
    texto(bytes, 8, 4) !== 'WEBP' ||
    lerUint32LittleEndian(bytes, 4) + 8 !== bytes.length
  ) {
    return null;
  }

  let dimensoesCanvas: Dimensoes | null = null;
  let dimensoesQuadro: Dimensoes | null = null;
  let temImagem = false;
  let indiceChunk = 0;
  let offset = 12;

  while (offset + 8 <= bytes.length) {
    const tipoChunk = texto(bytes, offset, 4);
    const tamanhoChunk = lerUint32LittleEndian(bytes, offset + 4);
    const inicioDados = offset + 8;
    const fimChunk = inicioDados + tamanhoChunk + (tamanhoChunk % 2);
    if (fimChunk > bytes.length) return null;

    if (tipoChunk === 'VP8X') {
      if (indiceChunk !== 0 || tamanhoChunk < 10) return null;
      dimensoesCanvas = {
        largura: 1 + lerUint24LittleEndian(bytes, inicioDados + 4),
        altura: 1 + lerUint24LittleEndian(bytes, inicioDados + 7),
      };
    } else if (tipoChunk === 'VP8L' && tamanhoChunk >= 5 && bytes[inicioDados] === 0x2f) {
      const byte1 = bytes[inicioDados + 1];
      const byte2 = bytes[inicioDados + 2];
      const byte3 = bytes[inicioDados + 3];
      const byte4 = bytes[inicioDados + 4];
      dimensoesQuadro = {
        largura: 1 + ((byte2 & 0x3f) << 8) + byte1,
        altura: 1 + ((byte4 & 0x0f) << 10) + (byte3 << 2) + ((byte2 & 0xc0) >> 6),
      };
      temImagem = true;
    } else if (
      tipoChunk === 'VP8 ' &&
      tamanhoChunk >= 10 &&
      bytes[inicioDados + 3] === 0x9d &&
      bytes[inicioDados + 4] === 0x01 &&
      bytes[inicioDados + 5] === 0x2a
    ) {
      dimensoesQuadro = {
        largura: lerUint16LittleEndian(bytes, inicioDados + 6) & 0x3fff,
        altura: lerUint16LittleEndian(bytes, inicioDados + 8) & 0x3fff,
      };
      temImagem = true;
    } else if (tipoChunk === 'ANMF' && tamanhoChunk >= 24) {
      temImagem = true;
    }

    offset = fimChunk;
    indiceChunk += 1;
  }

  if (offset !== bytes.length || !temImagem) return null;
  return dimensoesCanvas ?? dimensoesQuadro;
}

function lerUint16LittleEndian(bytes: Uint8Array, inicio: number): number {
  return bytes[inicio] | (bytes[inicio + 1] << 8);
}

function identificarFormato(bytes: Uint8Array): Omit<FormatoImagem, 'extensao'> | null {
  const png = dimensoesPng(bytes);
  if (png) return { ...png, mimeType: 'image/png' };

  const jpeg = dimensoesJpeg(bytes);
  if (jpeg) return { ...jpeg, mimeType: 'image/jpeg' };

  const webp = dimensoesWebp(bytes);
  if (webp) return { ...webp, mimeType: 'image/webp' };

  return null;
}

function extensaoCompativel(nome: string, mimeType: FormatoImagem['mimeType']): boolean {
  const extensao = nome.trim().toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  if (!extensao) return false;
  if (mimeType === 'image/jpeg') return extensao === 'jpg' || extensao === 'jpeg';
  if (mimeType === 'image/png') return extensao === 'png';
  return extensao === 'webp';
}

export function validarImagemRecebida(
  nomeArquivo: string,
  mimeDeclarado: string,
  bytes: Uint8Array,
): ResultadoValidacaoImagem {
  if (bytes.byteLength > TAMANHO_MAXIMO_IMAGEM_BYTES) {
    return {
      ok: false,
      motivo: 'tamanho',
      mensagem: 'A imagem ajustada excede o limite de 2 MB.',
    };
  }

  const formato = identificarFormato(bytes);
  if (!formato) {
    return {
      ok: false,
      motivo: 'formato',
      mensagem: 'Formato não suportado. Envie somente imagens JPEG, PNG ou WebP válidas.',
    };
  }

  if (
    mimeDeclarado.split(';', 1)[0].trim().toLowerCase() !== formato.mimeType ||
    !extensaoCompativel(nomeArquivo, formato.mimeType)
  ) {
    return {
      ok: false,
      motivo: 'formato',
      mensagem: 'O conteúdo da imagem não corresponde ao formato declarado.',
    };
  }

  if (
    formato.largura < 1 ||
    formato.altura < 1 ||
    formato.largura > DIMENSAO_MAXIMA_IMAGEM ||
    formato.altura > DIMENSAO_MAXIMA_IMAGEM
  ) {
    return {
      ok: false,
      motivo: 'dimensoes',
      mensagem: 'As dimensões da imagem devem ser de até 1600 px por lado.',
    };
  }

  const extensao = formato.mimeType === 'image/jpeg'
    ? 'jpg'
    : formato.mimeType === 'image/png'
      ? 'png'
      : 'webp';

  return {
    ok: true,
    imagem: { ...formato, extensao },
    bytes: bytes.byteLength,
  };
}

export function validarMiniaturaRecebida(
  nomeArquivo: string,
  mimeDeclarado: string,
  bytes: Uint8Array,
): ResultadoValidacaoImagem {
  if (bytes.byteLength > TAMANHO_MAXIMO_MINIATURA_BYTES) {
    return {
      ok: false,
      motivo: 'tamanho',
      mensagem: 'A miniatura excede o limite de 128 KB.',
    };
  }

  const validacao = validarImagemRecebida(nomeArquivo, mimeDeclarado, bytes);
  if (!validacao.ok) return validacao;
  if (
    validacao.imagem.largura > DIMENSAO_MAXIMA_MINIATURA ||
    validacao.imagem.altura > DIMENSAO_MAXIMA_MINIATURA
  ) {
    return {
      ok: false,
      motivo: 'dimensoes',
      mensagem: 'A miniatura deve ter no máximo 160 px por lado.',
    };
  }

  return validacao;
}

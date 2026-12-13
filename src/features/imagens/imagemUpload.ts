import { supabase } from '../../shared/supabase';
import type { ImagemAjustada } from './ajustarImagem';

export type TipoImagem = 'pixel_art' | 'ilustracao' | 'retrato';
export type TipoImagemNaoPixel = Exclude<TipoImagem, 'pixel_art'>;

export type DadosImagemParaEnvio = ImagemAjustada & {
  bytes: number;
  etiquetas: string[];
  nome: string;
  pixel_art_compartilhada: boolean;
  tipo: TipoImagem;
};

export type ResultadoPreparacaoImagem =
  | { ok: true; dados: DadosImagemParaEnvio }
  | { ok: false; mensagem: string };

export const TAMANHO_MAXIMO_IMAGEM_ORIGINAL = 15 * 1024 * 1024;
const FORMATOS_IMAGEM_ACEITOS = new Set(['image/jpeg', 'image/png', 'image/webp']);

export type ResultadoValidacaoArquivoImagem =
  | { ok: true }
  | { ok: false; motivo: 'formato' | 'tamanho'; mensagem: string };

export function validarArquivoImagem(
  arquivo: Pick<Blob, 'size' | 'type'>,
): ResultadoValidacaoArquivoImagem {
  if (arquivo.size > TAMANHO_MAXIMO_IMAGEM_ORIGINAL) {
    return {
      ok: false,
      motivo: 'tamanho',
      mensagem: 'Arquivo muito grande. O limite do arquivo original é 15 MB.',
    };
  }

  if (!FORMATOS_IMAGEM_ACEITOS.has(arquivo.type.toLocaleLowerCase())) {
    return {
      ok: false,
      motivo: 'formato',
      mensagem: 'Formato não suportado. Envie uma imagem JPEG, PNG ou WebP.',
    };
  }

  return { ok: true };
}

export function normalizarEtiquetas(etiquetas: readonly string[]): string[] {
  const resultado: string[] = [];
  const chaves = new Set<string>();

  for (const etiqueta of etiquetas) {
    const nome = etiqueta.trim();
    const chave = nome.toLocaleLowerCase('pt-BR');
    if (!nome || chaves.has(chave)) continue;
    chaves.add(chave);
    resultado.push(nome);
  }

  return resultado;
}

export async function buscarEtiquetasSugeridas(): Promise<string[]> {
  const { data, error } = await supabase
    .from('midias')
    .select('etiquetas')
    .order('enviado_em', { ascending: false });
  if (error) throw error;
  if (!data) throw new Error('Não foi possível carregar as etiquetas usadas.');
  return normalizarEtiquetas(data.flatMap((midia) => midia.etiquetas));
}

export function prepararDadosImagemParaEnvio(
  nome: string,
  etiquetas: readonly string[],
  imagem: ImagemAjustada | null,
  pixelArt: boolean,
  tipoImagem: TipoImagemNaoPixel,
): ResultadoPreparacaoImagem {
  const nomeTratado = nome.trim();
  if (!nomeTratado) return { ok: false, mensagem: 'Informe o nome da imagem.' };

  const etiquetasTratadas = normalizarEtiquetas(etiquetas);
  if (etiquetasTratadas.length === 0) {
    return { ok: false, mensagem: 'Adicione ao menos uma etiqueta.' };
  }

  if (!imagem) return { ok: false, mensagem: 'Selecione uma imagem para enviar.' };

  return {
    ok: true,
    dados: {
      ...imagem,
      bytes: imagem.blob.size,
      etiquetas: etiquetasTratadas,
      nome: nomeTratado,
      pixel_art_compartilhada: pixelArt,
      tipo: pixelArt ? 'pixel_art' : tipoImagem,
    },
  };
}

export const FAIXA_TAMANHO_RETRATO = {
  minimo: 128,
  maximo: 1600,
  padrao: 1080,
  atalhos: [128, 256, 512, 1024, 1080, 1600],
} as const;

export function formatarBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

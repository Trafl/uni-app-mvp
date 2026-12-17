import { filtrarPorNome } from '../../shared/paginacaoLista';
import type { Database } from '../../tipos/database';
import type { Papel } from '../auth/papel';
import { supabase } from '../../shared/supabase';

type LinhaMidia = Database['public']['Tables']['midias']['Row'];

export type ImagemBiblioteca = Pick<
  LinhaMidia,
  | 'id'
  | 'bucket_id'
  | 'caminho_storage'
  | 'caminho_miniatura'
  | 'largura'
  | 'altura'
  | 'nome'
  | 'etiquetas'
  | 'tipo'
  | 'pixel_art_compartilhada'
  | 'enviado_por'
  | 'enviado_em'
> & {
  usos: number;
};

export type AbaImagens = 'biblioteca' | 'minhas';
export type FiltroTipoImagem = 'todos' | 'pixel_art' | 'ilustracao' | 'retrato';
export type OrdemImagens = 'recentes' | 'mais_usadas';

export async function buscarImagensDisponiveis(): Promise<ImagemBiblioteca[]> {
  const { data: midias, error: erroMidias } = await supabase
    .from('midias')
    .select('id, bucket_id, caminho_storage, caminho_miniatura, largura, altura, nome, etiquetas, tipo, pixel_art_compartilhada, enviado_por, enviado_em')
    .order('enviado_em', { ascending: false });
  if (erroMidias) throw erroMidias;
  if (!midias) throw new Error('Não foi possível carregar as imagens disponíveis.');
  if (midias.length === 0) return [];

  const { data: referencias, error: erroReferencias } = await supabase
    .from('midia_referencias')
    .select('midia_id')
    .in('midia_id', midias.map((midia) => midia.id));
  if (erroReferencias) throw erroReferencias;
  if (!referencias) throw new Error('Não foi possível carregar o uso das imagens.');

  const usosPorImagem = new Map<string, number>();
  for (const referencia of referencias) {
    usosPorImagem.set(referencia.midia_id, (usosPorImagem.get(referencia.midia_id) ?? 0) + 1);
  }

  return midias.map((midia) => ({ ...midia, usos: usosPorImagem.get(midia.id) ?? 0 }));
}

export function filtrarImagensDaAba(
  imagens: readonly ImagemBiblioteca[],
  aba: AbaImagens,
  papel: Papel,
  email: string,
): ImagemBiblioteca[] {
  if (aba === 'biblioteca') {
    if (papel === 'mestre') return [...imagens];
    return imagens.filter((imagem) => imagem.pixel_art_compartilhada && imagem.tipo === 'pixel_art');
  }

  if (papel === 'mestre') {
    return imagens.filter((imagem) => imagem.enviado_por === email);
  }
  return imagens.filter((imagem) => !imagem.pixel_art_compartilhada || imagem.enviado_por === email);
}

export function filtrarImagensBiblioteca(
  imagens: readonly ImagemBiblioteca[],
  busca: string,
  tipo: FiltroTipoImagem,
  ordem: OrdemImagens,
): ImagemBiblioteca[] {
  const porTipo = tipo === 'todos' ? [...imagens] : imagens.filter((imagem) => imagem.tipo === tipo);
  const pesquisaveis = porTipo.map((imagem) => ({
    imagem,
    nome: `${imagem.nome} ${imagem.etiquetas.join(' ')}`,
  }));
  const filtradas = filtrarPorNome(pesquisaveis, busca).map((item) => item.imagem);

  return filtradas.sort((a, b) => {
    if (ordem === 'mais_usadas' && a.usos !== b.usos) return b.usos - a.usos;
    return Date.parse(b.enviado_em) - Date.parse(a.enviado_em);
  });
}

export type MidiaResumo = Pick<
  LinhaMidia,
  'id' | 'bucket_id' | 'caminho_storage' | 'caminho_miniatura' | 'nome' | 'tipo'
>;

type MidiaComCaminhos = Pick<
  LinhaMidia,
  'bucket_id' | 'caminho_storage' | 'caminho_miniatura' | 'nome'
>;

export async function apagarImagemBiblioteca(imagem: ImagemBiblioteca): Promise<void> {
  const { error } = await supabase.rpc('apagar_midia', { p_midia: imagem.id });
  if (error) throw error;

  const caminhos = [imagem.caminho_storage, imagem.caminho_miniatura].filter(
    (caminho): caminho is string => Boolean(caminho),
  );
  if (caminhos.length > 0) {
    const { error: erroStorage } = await supabase.storage.from(imagem.bucket_id).remove(caminhos);
    if (erroStorage) throw erroStorage;
  }
}

export async function buscarMidiasPorIds(ids: readonly string[]): Promise<MidiaResumo[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from('midias')
    .select('id, bucket_id, caminho_storage, caminho_miniatura, nome, tipo')
    .in('id', [...ids]);
  if (error) throw error;
  if (!data) throw new Error('Não foi possível carregar as imagens do texto.');
  return data;
}

// Filtro do comando `/imagem/<etiqueta>/<nome>`: a etiqueta precisa constar
// nas etiquetas da imagem e o nome precisa constar no nome dela.
export function filtrarImagensPorEtiquetaENome(
  imagens: readonly ImagemBiblioteca[],
  etiqueta: string,
  nome: string,
): ImagemBiblioteca[] {
  let resultado = [...imagens];

  if (etiqueta.trim()) {
    resultado = filtrarPorNome(
      resultado.map((imagem) => ({ imagem, nome: imagem.etiquetas.join(' ') })),
      etiqueta,
    ).map((item) => item.imagem);
  }
  if (nome.trim()) {
    resultado = filtrarPorNome(
      resultado.map((imagem) => ({ imagem, nome: imagem.nome })),
      nome,
    ).map((item) => item.imagem);
  }

  return filtrarImagensBiblioteca(resultado, '', 'todos', 'recentes');
}

export async function criarUrlMiniatura(imagem: MidiaComCaminhos): Promise<string | null> {
  if (!imagem.caminho_miniatura) return null;

  const { data, error } = await supabase.storage
    .from(imagem.bucket_id)
    .createSignedUrl(imagem.caminho_miniatura, 900);
  if (error) throw error;
  if (!data?.signedUrl) throw new Error(`Não foi possível gerar a miniatura de ${imagem.nome}.`);
  return data.signedUrl;
}

export async function criarUrlImagemCompleta(imagem: MidiaComCaminhos): Promise<string> {
  const { data, error } = await supabase.storage
    .from(imagem.bucket_id)
    .createSignedUrl(imagem.caminho_storage, 900);
  if (error) throw error;
  if (!data?.signedUrl) throw new Error(`Não foi possível abrir a imagem ${imagem.nome}.`);
  return data.signedUrl;
}

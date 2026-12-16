import { supabase } from '../../shared/supabase';

// F8.3 — sistema de jogo: PDFs em bucket próprio ('sistema', caminho
// 'sistema/...', até 15 MB) e atalhos de referência com ordem.
// RLS: todos os autenticados leem; só o mestre envia, edita e apaga.

const TAMANHO_MAX_PDF = 15 * 1024 * 1024;
const BUCKET_SISTEMA = 'sistema';

export type PdfSistema = {
  id: string;
  nome: string;
  caminho_storage: string;
  bytes: number;
  ordem: number;
  enviado_em: string;
  bucket_id: string;
};

export type AtalhoSistema = {
  id: string;
  nome: string;
  link: string | null;
  texto_referencia: string | null;
  ordem: number;
};

export async function buscarPdfs(): Promise<PdfSistema[]> {
  const { data, error } = await supabase
    .from('pdfs_sistema')
    .select('id, nome, caminho_storage, bytes, ordem, enviado_em, bucket_id')
    .order('ordem')
    .order('enviado_em');
  if (error) throw error;
  return data ?? [];
}

export async function buscarAtalhos(): Promise<AtalhoSistema[]> {
  const { data, error } = await supabase
    .from('atalhos_sistema')
    .select('id, nome, link, texto_referencia, ordem')
    .order('ordem')
    .order('nome');
  if (error) throw error;
  return data ?? [];
}

// URL assinada de curta duração para abrir/baixar o PDF.
export async function urlPdf(pdf: PdfSistema): Promise<string> {
  const bucket = pdf.bucket_id || BUCKET_SISTEMA;
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(pdf.caminho_storage, 120);
  if (error) throw error;
  return data.signedUrl;
}

export async function enviarPdf(arquivo: File, nome: string): Promise<PdfSistema> {
  if (arquivo.type !== 'application/pdf') {
    throw new Error('O arquivo precisa ser um PDF.');
  }
  if (arquivo.size > TAMANHO_MAX_PDF) {
    throw new Error('O PDF pode ter no máximo 15 MB.');
  }
  const caminho = `sistema/${crypto.randomUUID()}.pdf`;
  const { error: erroUpload } = await supabase.storage
    .from(BUCKET_SISTEMA)
    .upload(caminho, arquivo, { contentType: 'application/pdf' });
  if (erroUpload) throw erroUpload;

  const { data: pdf, error } = await supabase
    .from('pdfs_sistema')
    .insert({
      nome: nome.trim() || arquivo.name.replace(/\.pdf$/i, ''),
      caminho_storage: caminho,
      bytes: arquivo.size,
      bucket_id: BUCKET_SISTEMA,
      ordem: await proximaOrdem('pdfs_sistema'),
    })
    .select('id, nome, caminho_storage, bytes, ordem, enviado_em, bucket_id')
    .single();
  if (error) {
    // Rollback: não deixa objeto órfão no Storage.
    await supabase.storage.from(BUCKET_SISTEMA).remove([caminho]);
    throw error;
  }
  return pdf as PdfSistema;
}

export async function apagarPdf(pdf: PdfSistema): Promise<void> {
  const { error: erroStorage } = await supabase.storage
    .from(pdf.bucket_id || BUCKET_SISTEMA)
    .remove([pdf.caminho_storage]);
  if (erroStorage) throw erroStorage;
  const { error } = await supabase.from('pdfs_sistema').delete().eq('id', pdf.id);
  if (error) throw error;
}

// ---------- atalhos ----------

export async function criarAtalho(dados: {
  nome: string;
  link?: string;
  texto_referencia?: string;
}): Promise<void> {
  const nome = dados.nome.trim();
  if (!nome) throw new Error('O nome do atalho não pode ficar vazio.');
  const { error } = await supabase.from('atalhos_sistema').insert({
    nome,
    link: dados.link?.trim() || null,
    texto_referencia: dados.texto_referencia?.trim() || null,
    ordem: await proximaOrdem('atalhos_sistema'),
  });
  if (error) throw error;
}

export async function atualizarAtalho(
  id: string,
  dados: { nome: string; link: string | null; texto_referencia: string | null },
): Promise<void> {
  const { error } = await supabase
    .from('atalhos_sistema')
    .update({
      nome: dados.nome.trim(),
      link: dados.link?.trim() || null,
      texto_referencia: dados.texto_referencia?.trim() || null,
    })
    .eq('id', id);
  if (error) throw error;
}

export async function apagarAtalho(id: string): Promise<void> {
  const { error } = await supabase.from('atalhos_sistema').delete().eq('id', id);
  if (error) throw error;
}

// Sobe/desce um item trocando o `ordem` com o vizinho.
export async function moverAtalho(id: string, direcao: -1 | 1, lista: AtalhoSistema[]): Promise<void> {
  const indice = lista.findIndex((a) => a.id === id);
  const vizinho = lista[indice + direcao];
  if (indice < 0 || !vizinho) return;
  const atual = lista[indice];
  const { error: e1 } = await supabase
    .from('atalhos_sistema')
    .update({ ordem: vizinho.ordem })
    .eq('id', atual.id);
  if (e1) throw e1;
  const { error: e2 } = await supabase
    .from('atalhos_sistema')
    .update({ ordem: atual.ordem })
    .eq('id', vizinho.id);
  if (e2) throw e2;
}

async function proximaOrdem(tabela: 'pdfs_sistema' | 'atalhos_sistema'): Promise<number> {
  const { data } = await supabase
    .from(tabela)
    .select('ordem')
    .order('ordem', { ascending: false })
    .limit(1);
  return ((data?.[0]?.ordem as number | undefined) ?? -1) + 1;
}

export function formatarTamanho(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

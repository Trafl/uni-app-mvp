import { supabase } from '../../shared/supabase';
import { sincronizarLinks } from '../links/links';

// F8.1 — guia da aventura: um guia por sessão (título + data) com seções
// de tipo fixo. Só o mestre acessa (RLS); o checklist tem itens marcáveis.

export const TIPOS_SECAO_GUIA = [
  'sinopse',
  'objetivos',
  'cenas',
  'npcs',
  'lore',
  'itens',
  'checklist',
] as const;

export type TipoSecaoGuia = (typeof TIPOS_SECAO_GUIA)[number];

export const ROTULO_SECAO_GUIA: Record<TipoSecaoGuia, string> = {
  sinopse: 'Sinopse',
  objetivos: 'Objetivos',
  cenas: 'Cenas',
  npcs: 'NPCs envolvidos',
  lore: 'Lore relacionada',
  itens: 'Itens e recompensas',
  checklist: 'Checklist',
};

export type GuiaSessao = {
  id: string;
  titulo: string;
  data: string;
  criado_em: string;
};

export type SecaoGuia = {
  id: string;
  guia_id: string;
  tipo: TipoSecaoGuia;
  conteudo_md: string;
  ordem: number;
};

export type ItemChecklist = {
  id: string;
  secao_id: string;
  texto: string;
  feito: boolean;
  ordem: number;
};

export async function buscarGuias(): Promise<GuiaSessao[]> {
  const { data, error } = await supabase
    .from('guias_sessao')
    .select('id, titulo, data, criado_em')
    .order('data', { ascending: false })
    .order('criado_em', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function buscarSecoesGuia(guiaId: string): Promise<SecaoGuia[]> {
  const { data, error } = await supabase
    .from('guia_secoes')
    .select('id, guia_id, tipo, conteudo_md, ordem')
    .eq('guia_id', guiaId)
    .order('ordem');
  if (error) throw error;
  return (data ?? []) as SecaoGuia[];
}

export async function buscarItensChecklist(secaoIds: readonly string[]): Promise<ItemChecklist[]> {
  if (secaoIds.length === 0) return [];
  const { data, error } = await supabase
    .from('guia_itens')
    .select('id, secao_id, texto, feito, ordem')
    .in('secao_id', [...secaoIds])
    .order('ordem');
  if (error) throw error;
  return data ?? [];
}

export async function criarGuia(titulo: string, data: string): Promise<GuiaSessao> {
  const tituloTratado = titulo.trim();
  if (!tituloTratado) throw new Error('O título do guia não pode ficar vazio.');
  if (!data) throw new Error('Informe a data da sessão.');

  const { data: guia, error } = await supabase
    .from('guias_sessao')
    .insert({ titulo: tituloTratado, data })
    .select('id, titulo, data, criado_em')
    .single();
  if (error) throw error;

  // Modelo de seções: guia novo já nasce com as sete seções vazias.
  const { error: erroSecoes } = await supabase.from('guia_secoes').insert(
    TIPOS_SECAO_GUIA.map((tipo, ordem) => ({ guia_id: guia.id, tipo, ordem })),
  );
  if (erroSecoes) throw erroSecoes;

  return guia as GuiaSessao;
}

export async function atualizarGuia(
  guiaId: string,
  campos: { titulo?: string; data?: string },
): Promise<void> {
  const { data, error } = await supabase
    .from('guias_sessao')
    .update(campos)
    .eq('id', guiaId)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('O guia não foi encontrado.');
}

export async function apagarGuia(guiaId: string): Promise<void> {
  // links é polimórfico (sem FK): limpa as origens 'guia' antes.
  await supabase.from('links').delete().eq('origem_tipo', 'guia').eq('origem_id', guiaId);
  const { data, error } = await supabase
    .from('guias_sessao')
    .delete()
    .eq('id', guiaId)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('O guia não foi encontrado.');
}

// F8.2 — duplicar cria uma cópia editável: novo guia com o mesmo conteúdo
// das seções e dos itens do checklist (IDs novos, sem links copiados —
// a origem 'guia' é o guia novo e nasce vazia até o próximo salvamento).
export async function duplicarGuia(guiaId: string): Promise<GuiaSessao> {
  const [guias, secoes] = await Promise.all([buscarGuias(), buscarSecoesGuia(guiaId)]);
  const original = guias.find((g) => g.id === guiaId);
  if (!original) throw new Error('O guia não foi encontrado.');
  const itens = await buscarItensChecklist(secoes.map((s) => s.id));

  const { data: copia, error } = await supabase
    .from('guias_sessao')
    .insert({ titulo: `${original.titulo} (cópia)`, data: original.data })
    .select('id, titulo, data, criado_em')
    .single();
  if (error) throw error;
  const novoGuia = copia as GuiaSessao;

  const mapaSecoes = new Map<string, string>();
  for (const secao of secoes) {
    const { data: novaSecao, error: erroSecao } = await supabase
      .from('guia_secoes')
      .insert({
        guia_id: novoGuia.id,
        tipo: secao.tipo,
        conteudo_md: secao.conteudo_md,
        ordem: secao.ordem,
      })
      .select('id')
      .single();
    if (erroSecao) throw erroSecao;
    mapaSecoes.set(secao.id, novaSecao.id);
  }

  const itensNovos = itens
    .map((item) => {
      const secaoId = mapaSecoes.get(item.secao_id);
      if (!secaoId) return null;
      return { secao_id: secaoId, texto: item.texto, feito: item.feito, ordem: item.ordem };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
  if (itensNovos.length) {
    const { error: erroItens } = await supabase.from('guia_itens').insert(itensNovos);
    if (erroItens) throw erroItens;
  }

  // Os links '/' do conteúdo copiado passam a apontar para o guia novo.
  await sincronizarLinksGuia(novoGuia.id);
  return novoGuia;
}

export async function salvarSecaoGuia(secao: SecaoGuia, guiaId: string): Promise<void> {
  const { error } = await supabase
    .from('guia_secoes')
    .update({ conteudo_md: secao.conteudo_md })
    .eq('id', secao.id);
  if (error) throw error;
  await sincronizarLinksGuia(guiaId);
}

export async function adicionarSecaoGuia(guiaId: string, tipo: TipoSecaoGuia): Promise<void> {
  const { data: ultimas } = await supabase
    .from('guia_secoes')
    .select('ordem')
    .eq('guia_id', guiaId)
    .order('ordem', { ascending: false })
    .limit(1);
  const ordem = (ultimas?.[0]?.ordem ?? -1) + 1;
  const { error } = await supabase
    .from('guia_secoes')
    .insert({ guia_id: guiaId, tipo, ordem });
  if (error) throw error;
}

export async function apagarSecaoGuia(secaoId: string, guiaId: string): Promise<void> {
  const { error } = await supabase.from('guia_secoes').delete().eq('id', secaoId);
  if (error) throw error;
  await sincronizarLinksGuia(guiaId);
}

// Itens do checklist: texto, marcar/desmarcar e ordem.
export async function adicionarItemChecklist(secaoId: string): Promise<void> {
  const { data: ultimos } = await supabase
    .from('guia_itens')
    .select('ordem')
    .eq('secao_id', secaoId)
    .order('ordem', { ascending: false })
    .limit(1);
  const ordem = (ultimos?.[0]?.ordem ?? -1) + 1;
  const { error } = await supabase
    .from('guia_itens')
    .insert({ secao_id: secaoId, texto: 'Novo item', ordem });
  if (error) throw error;
}

export async function atualizarItemChecklist(
  item: Pick<ItemChecklist, 'id' | 'texto' | 'feito'>,
): Promise<void> {
  const { error } = await supabase
    .from('guia_itens')
    .update({ texto: item.texto, feito: item.feito })
    .eq('id', item.id);
  if (error) throw error;
}

export async function apagarItemChecklist(itemId: string): Promise<void> {
  const { error } = await supabase.from('guia_itens').delete().eq('id', itemId);
  if (error) throw error;
}

// Links '/': a origem é o guia inteiro — ao salvar qualquer seção, o sync
// junta o markdown de todas elas para não apagar links das outras.
async function sincronizarLinksGuia(guiaId: string): Promise<void> {
  const secoes = await buscarSecoesGuia(guiaId);
  const conteudo = secoes.map((s) => s.conteudo_md).join('\n\n');
  await sincronizarLinks('guia', guiaId, conteudo);
}

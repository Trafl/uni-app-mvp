import { supabase } from '../../shared/supabase';
import { sincronizarLinks } from '../links/links';
import { ordenarGuias, type CamposGuia } from './regrasGuia';

// F8.1 — guia da aventura: um guia por sessão (título, com data e hora opcionais) com seções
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
  /** AAAA-MM-DD; nulo é anotação do mestre, sem sessão marcada (F18.1). */
  data: string | null;
  /** HH:MM, no horário de Brasília; só com a data. */
  hora: string | null;
  criado_em: string;
  /** Quando os jogadores foram avisados; nulo é aviso desligado. */
  aviso_em: string | null;
  aviso_mudanca_em: string | null;
  /** A data e a hora que os jogadores receberam por último. */
  aviso_data: string | null;
  aviso_hora: string | null;
  /** Horas antes da sessão em que o lembrete sai (F18.2). */
  lembrete_horas: number;
  /** Quando o lembrete vai sair; nulo é sem lembrete. O banco refaz sozinho. */
  lembrete_sai_em: string | null;
  /** Quando o lembrete saiu. */
  lembrete_em: string | null;
};

const COLUNAS_GUIA =
  'id, titulo, data, hora, criado_em, aviso_em, aviso_mudanca_em, aviso_data, aviso_hora, lembrete_horas, lembrete_sai_em, lembrete_em';

const SEM_AVISO = { aviso_em: null, aviso_mudanca_em: null, aviso_data: null, aviso_hora: null };

/** O banco devolve HH:MM:SS; a tela usa HH:MM. */
function lerGuia(linha: GuiaSessao): GuiaSessao {
  const semSegundos = (hora: string | null) => hora?.slice(0, 5) ?? null;
  return { ...linha, hora: semSegundos(linha.hora), aviso_hora: semSegundos(linha.aviso_hora) };
}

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
  const { data, error } = await supabase.from('guias_sessao').select(COLUNAS_GUIA);
  if (error) throw error;
  return ordenarGuias((data ?? []).map(lerGuia));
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

export async function criarGuia(campos: CamposGuia): Promise<GuiaSessao> {
  const { data: guia, error } = await supabase
    .from('guias_sessao')
    .insert(paraGravar(campos))
    .select(COLUNAS_GUIA)
    .single();
  if (error) throw error;

  // Modelo de seções: guia novo já nasce com as sete seções vazias.
  const { error: erroSecoes } = await supabase.from('guia_secoes').insert(
    TIPOS_SECAO_GUIA.map((tipo, ordem) => ({ guia_id: guia.id, tipo, ordem })),
  );
  if (erroSecoes) throw erroSecoes;

  return lerGuia(guia);
}

function paraGravar({ titulo, data, hora }: CamposGuia) {
  return { titulo: titulo.trim(), data: data || null, hora: hora || null };
}

async function gravarGuia(
  guiaId: string,
  mudancas: Partial<Omit<GuiaSessao, 'id' | 'criado_em'>>,
): Promise<GuiaSessao> {
  const { data, error } = await supabase
    .from('guias_sessao')
    .update(mudancas)
    .eq('id', guiaId)
    .select(COLUNAS_GUIA)
    .maybeSingle();
  // 23514: o aviso foi ligado em outro aparelho e a sessão ficaria sem data ou hora.
  if (error?.code === '23514') {
    throw new Error('O guia mudou em outro aparelho. Recarregue a página e tente de novo.');
  }
  if (error) throw error;
  if (!data) throw new Error('O guia não foi encontrado.');
  return lerGuia(data);
}

/** `desligarAviso`: a sessão avisada ficou sem data ou sem hora. */
export async function atualizarGuia(
  guiaId: string,
  campos: CamposGuia,
  desligarAviso = false,
): Promise<GuiaSessao> {
  return gravarGuia(guiaId, { ...paraGravar(campos), ...(desligarAviso ? SEM_AVISO : {}) });
}

/** A sessão sai de "Próxima sessão". Os jogadores não recebem nada. */
export async function desligarAvisoSessao(guiaId: string): Promise<GuiaSessao> {
  return gravarGuia(guiaId, SEM_AVISO);
}

/** Vale na hora e refaz o lembrete. Os jogadores não recebem nada. */
export async function salvarTempoLembrete(guiaId: string, horas: number): Promise<GuiaSessao> {
  return gravarGuia(guiaId, { lembrete_horas: horas });
}

export async function buscarGuia(guiaId: string): Promise<GuiaSessao> {
  const { data, error } = await supabase
    .from('guias_sessao')
    .select(COLUNAS_GUIA)
    .eq('id', guiaId)
    .single();
  if (error) throw error;
  return lerGuia(data);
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
// A data, a hora e o tempo do lembrete vão junto; o aviso nasce desligado (F18.1, F18.2).
export async function duplicarGuia(guiaId: string): Promise<GuiaSessao> {
  const [guias, secoes] = await Promise.all([buscarGuias(), buscarSecoesGuia(guiaId)]);
  const original = guias.find((g) => g.id === guiaId);
  if (!original) throw new Error('O guia não foi encontrado.');
  const itens = await buscarItensChecklist(secoes.map((s) => s.id));

  const { data: copia, error } = await supabase
    .from('guias_sessao')
    .insert({
      titulo: `${original.titulo} (cópia)`,
      data: original.data,
      hora: original.hora,
      lembrete_horas: original.lembrete_horas,
    })
    .select(COLUNAS_GUIA)
    .single();
  if (error) throw error;
  const novoGuia = lerGuia(copia);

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

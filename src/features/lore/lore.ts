import { supabase } from '../../shared/supabase';
import type { Tables, TablesInsert, TablesUpdate } from '../../tipos/database';

// Lore (spec seção 7): árvore de pastas e documentos em `nos_lore`.
// Escrita só do mestre (o RLS garante); a leitura do jogador vem da
// liberação (F6.3). A trigger `validar_ciclo_lore` impede ciclos no banco;
// os helpers abaixo só evitam oferecer opções inválidas na interface.

export type NoLore = Tables<'nos_lore'>;
export type TipoNoLore = NoLore['tipo'];
export type LiberacaoLore = Tables<'liberacoes_lore'>;
export type ModoLiberacao = LiberacaoLore['modo'];

export type NoLoreComCaminho = NoLore & { caminho: string };

export type NoLoreArvore = NoLore & { filhos: NoLoreArvore[] };

// Busca todos os nós visíveis para o usuário (mestre vê tudo; o jogador
// recebe só os liberados — usado já na F6.3).
export async function buscarNosLore(): Promise<NoLore[]> {
  const { data, error } = await supabase
    .from('nos_lore')
    .select('*')
    .order('ordem')
    .order('titulo');
  if (error) throw error;
  return data ?? [];
}

export async function criarNoLore(no: TablesInsert<'nos_lore'>): Promise<NoLore> {
  const { data, error } = await supabase
    .from('nos_lore')
    .insert(no)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function atualizarNoLore(id: string, campos: TablesUpdate<'nos_lore'>): Promise<void> {
  const { error } = await supabase.from('nos_lore').update(campos).eq('id', id);
  if (error) throw error;
}

// ---------- liberações por ficha (spec 7.4, F6.3) ----------
// Allowlist em liberacoes_lore: cada linha liga um nó a uma ficha de PC.
// 'recursivo' cobre os descendentes (inclusive os criados depois);
// 'so_no' vale só para o nó. A trigger garante que só PC recebe lore.

export async function buscarLiberacoes(): Promise<LiberacaoLore[]> {
  const { data, error } = await supabase.from('liberacoes_lore').select('*');
  if (error) throw error;
  return data ?? [];
}

// Libera um ou mais nós para uma ficha. Upsert: liberar de novo troca o modo.
export async function liberarNos(
  noIds: readonly string[],
  personagemId: string,
  modo: ModoLiberacao,
): Promise<void> {
  const { error } = await supabase.from('liberacoes_lore').upsert(
    noIds.map((no_id) => ({ no_id, personagem_id: personagemId, modo })),
    { onConflict: 'no_id,personagem_id' },
  );
  if (error) throw error;
}

export async function revogarLiberacao(noId: string, personagemId: string): Promise<void> {
  const { error } = await supabase
    .from('liberacoes_lore')
    .delete()
    .eq('no_id', noId)
    .eq('personagem_id', personagemId);
  if (error) throw error;
}

// Remove um documento solto: apaga links e referências de imagem do nó
// junto (mesma limpeza que apagar_pasta faz para pastas).
export async function removerNoLore(id: string): Promise<void> {
  await supabase.from('links').delete().eq('origem_tipo', 'no').eq('origem_id', id);
  await supabase
    .from('midia_referencias')
    .delete()
    .eq('origem_tipo', 'no_lore')
    .eq('origem_id', id);
  const { error } = await supabase.from('nos_lore').delete().eq('id', id);
  if (error) throw error;
}

// Apagar pasta: p_destino move os documentos para outra pasta e apaga só
// as pastas; sem destino apaga a árvore inteira. Devolve documentos afetados.
export async function apagarPastaLore(pastaId: string, destinoId?: string): Promise<number> {
  const { data, error } = await supabase.rpc('apagar_pasta', {
    p_pasta: pastaId,
    ...(destinoId ? { p_destino: destinoId } : {}),
  });
  if (error) throw error;
  return data ?? 0;
}

// Monta a árvore a partir da lista plana. Pastas ordenam antes de
// documentos dentro do mesmo pai? Não: a ordem é `ordem` e depois título,
// como veio do banco. Documento sempre tem pai (check do schema).
export function montarArvoreLore(nos: readonly NoLore[]): NoLoreArvore[] {
  const porId = new Map<string, NoLoreArvore>();
  for (const no of nos) porId.set(no.id, { ...no, filhos: [] });
  const raizes: NoLoreArvore[] = [];
  for (const no of porId.values()) {
    if (no.pai_id && porId.has(no.pai_id)) {
      porId.get(no.pai_id)!.filhos.push(no);
    } else {
      raizes.push(no);
    }
  }
  return raizes;
}

// Ids de todos os descendentes de um nó (inclusive ele). Usado para não
// oferecer a própria pasta nem descendentes como destino de movimento.
export function nosDaSubarvoreLore(no: NoLore, todos: readonly NoLore[]): Set<string> {
  const filhosPorPai = new Map<string | null, NoLore[]>();
  for (const n of todos) {
    const chave = n.pai_id;
    const lista = filhosPorPai.get(chave) ?? [];
    lista.push(n);
    filhosPorPai.set(chave, lista);
  }
  const ids = new Set<string>();
  const pilha = [no.id];
  while (pilha.length > 0) {
    const id = pilha.pop()!;
    if (ids.has(id)) continue;
    ids.add(id);
    for (const filho of filhosPorPai.get(id) ?? []) pilha.push(filho.id);
  }
  return ids;
}

// Caminho de um nó até a raiz ("Planeta > Reino > Cidade"), para buscas e
// para diferenciar nomes repetidos (F6.4/F6.10).
export function caminhoDoNo(no: NoLore, todos: readonly NoLore[]): string {
  const porId = new Map(todos.map((n) => [n.id, n]));
  const partes: string[] = [];
  let atual: NoLore | undefined = no;
  const visitados = new Set<string>();
  while (atual && !visitados.has(atual.id)) {
    visitados.add(atual.id);
    partes.unshift(atual.titulo);
    atual = atual.pai_id ? porId.get(atual.pai_id) : undefined;
  }
  return partes.join(' > ');
}

// Texto da data opcional de pasta/documento: ano do mundo (aceita
// negativo) + texto de exibição livre.
export function textoDataNo(no: Pick<NoLore, 'ano_mundo' | 'texto_data'>): string {
  const partes: string[] = [];
  if (no.ano_mundo !== null && no.ano_mundo !== undefined) {
    partes.push(`Ano ${no.ano_mundo}`);
  }
  if (no.texto_data) partes.push(no.texto_data);
  return partes.join(' — ');
}

// Pastas que podem receber documentos/movimentos: todas as pastas,
// exceto a própria subárvore quando o movimento é de pasta.
export function pastasDestino(
  todos: readonly NoLore[],
  excluirIds?: ReadonlySet<string>,
): NoLore[] {
  return todos.filter(
    (no) => no.tipo === 'pasta' && !(excluirIds?.has(no.id) ?? false),
  );
}

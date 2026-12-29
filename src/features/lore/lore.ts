import { supabase } from '../../shared/supabase';
import {
  buscarMidiasPorIds,
  criarUrlImagemCompleta,
  criarUrlMiniatura,
} from '../imagens/bibliotecaImagens';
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

type NoDoCaminho = Pick<NoLore, 'id' | 'titulo' | 'pai_id'>;

// Caminho de um nó até a raiz ("Planeta > Reino > Cidade"), para buscas e
// para diferenciar nomes repetidos (F6.4/F6.10).
export function caminhoDoNo(no: NoDoCaminho, todos: readonly NoDoCaminho[]): string {
  const porId = new Map(todos.map((n) => [n.id, n]));
  const partes: string[] = [];
  let atual: NoDoCaminho | undefined = no;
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

// --- Imagens do nó (spec 7.9, F6.6): ícone de pasta 32×32 e capa de
// documento até 1600 px. nos_lore.midia_id aponta para a mídia; o trigger
// sincroniza midia_referencias para que a imagem siga a visibilidade do nó.

export type ImagemNo = {
  midiaId: string;
  nome: string;
  urlMiniatura: string | null;
  urlCompleta: string | null;
};

export async function buscarImagensNos(
  nos: readonly { id: string; midia_id: string | null }[],
): Promise<Map<string, ImagemNo>> {
  const idsMidia = [...new Set(nos.map((n) => n.midia_id).filter((id): id is string => Boolean(id)))];
  const resultado = new Map<string, ImagemNo>();
  if (idsMidia.length === 0) return resultado;

  const midias = await buscarMidiasPorIds(idsMidia);
  const porId = new Map(midias.map((midia) => [midia.id, midia]));

  await Promise.all(
    nos.map(async (no) => {
      if (!no.midia_id) return;
      const midia = porId.get(no.midia_id);
      if (!midia) return;
      let urlMiniatura: string | null = null;
      let urlCompleta: string | null = null;
      try {
        urlMiniatura = await criarUrlMiniatura(midia);
      } catch {
        urlMiniatura = null;
      }
      try {
        urlCompleta = await criarUrlImagemCompleta(midia);
      } catch {
        urlCompleta = null;
      }
      resultado.set(no.id, {
        midiaId: midia.id,
        nome: midia.nome,
        urlMiniatura: urlMiniatura ?? urlCompleta,
        urlCompleta: urlCompleta ?? urlMiniatura,
      });
    }),
  );
  return resultado;
}

// Troca ou remove a imagem do nó (ícone de pasta ou capa de documento):
// update direto em nos_lore.midia_id — o RLS limita ao mestre e o trigger
// sincroniza a referência; a mídia anterior permanece na biblioteca.
export async function definirImagemNo(noId: string, midiaId: string | null): Promise<void> {
  const { data, error } = await supabase
    .from('nos_lore')
    .update({ midia_id: midiaId })
    .eq('id', noId)
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Sem permissão para alterar a imagem deste nó.');
}

// --- Linha do tempo (spec 7.10, F6.7/F6.8) ---
// Eventos são documentos com ano_mundo preenchido; a ordem dentro do ano é
// posicao_ano (fracionária). Documento sem ano fica na lista "sem data".

const EPS_POSICAO = 1e-6;

function compararEventos(a: NoLore, b: NoLore): number {
  return (
    (a.ano_mundo ?? 0) - (b.ano_mundo ?? 0) ||
    (a.posicao_ano ?? Number.POSITIVE_INFINITY) -
      (b.posicao_ano ?? Number.POSITIVE_INFINITY) ||
    a.titulo.localeCompare(b.titulo)
  );
}

// Documentos com data, ordenados para a linha do tempo.
export function eventosDaLinhaDoTempo(nos: readonly NoLore[]): NoLore[] {
  return nos
    .filter((n) => n.tipo === 'documento' && n.ano_mundo !== null)
    .sort(compararEventos);
}

// Documentos sem ano do mundo — lista "sem data" separada.
export function eventosSemData(nos: readonly NoLore[]): NoLore[] {
  return nos
    .filter((n) => n.tipo === 'documento' && n.ano_mundo === null)
    .sort((a, b) => a.titulo.localeCompare(b.titulo));
}

function posicaoEntre(anterior: number | null, proximo: number | null): number {
  if (anterior !== null && proximo !== null) return (anterior + proximo) / 2;
  if (anterior !== null) return anterior + 1;
  if (proximo !== null) return proximo / 2;
  return 1;
}

// Posiciona `eventoId` antes ou depois de `referenciaId` dentro do mesmo
// ano. referenciaId null + 'antes' = início do ano; null + 'depois' = fim.
// Se a folga ficar menor que EPS_POSICAO, redistribui as posições do ano
// inteiro de forma uniforme (índice + 1), preservando a nova ordem.
// Devolve as atualizações a gravar — em redistribuição inclui os demais
// eventos do ano.
export function calcularPosicionamento(
  eventoId: string,
  referenciaId: string | null,
  lado: 'antes' | 'depois',
  eventos: readonly NoLore[],
): { id: string; posicao_ano: number }[] {
  const ordenados = [...eventos].sort(compararEventos);
  const evento = ordenados.find((n) => n.id === eventoId);
  if (!evento) return [];

  const restantes = ordenados.filter((n) => n.id !== eventoId);
  let indiceRef = -1;
  if (referenciaId !== null) {
    indiceRef = restantes.findIndex((n) => n.id === referenciaId);
    if (indiceRef < 0) return [];
  }
  const indice =
    referenciaId === null
      ? lado === 'antes'
        ? 0
        : restantes.length
      : lado === 'antes'
        ? indiceRef
        : indiceRef + 1;

  const anterior = indice > 0 ? restantes[indice - 1] : null;
  const proximo = indice < restantes.length ? restantes[indice] : null;
  const posicao = posicaoEntre(
    anterior?.posicao_ano ?? null,
    proximo?.posicao_ano ?? null,
  );

  const gapAnterior = anterior ? posicao - (anterior.posicao_ano ?? 0) : Infinity;
  const gapProximo = proximo ? (proximo.posicao_ano ?? 0) - posicao : Infinity;
  const apertado =
    (anterior !== null && gapAnterior < EPS_POSICAO) ||
    (proximo !== null && gapProximo < EPS_POSICAO);

  if (!apertado) {
    return [{ id: eventoId, posicao_ano: posicao }];
  }

  // Redistribuição: reespaça todo o ano com o evento na nova posição.
  const comEvento = [...restantes];
  comEvento.splice(indice, 0, evento);
  return comEvento.map((n, i) => ({ id: n.id, posicao_ano: i + 1 }));
}

// Aplica as atualizações de posicao_ano calculadas por calcularPosicionamento.
export async function aplicarPosicionamento(
  atualizacoes: readonly { id: string; posicao_ano: number }[],
): Promise<void> {
  await Promise.all(
    atualizacoes.map((u) =>
      atualizarNoLore(u.id, { posicao_ano: u.posicao_ano }),
    ),
  );
}

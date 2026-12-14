import { supabase } from '../../shared/supabase';
import { caminhoDoNo, type NoLore } from '../lore/lore';

// Links entre textos e destinos (spec 7.8, F6.4). No markdown o link é
// gravado como referência interna `[Rótulo](esquema:ID)` — nunca como
// caminho de pasta, então mover o nó não quebra o link. Esquemas:
//   lore:<uuid>          → destino_tipo 'no'
//   personagem:<uuid>    → destino_tipo 'personagem' (PC ou NPC)
//   item:<id>            → destino_tipo 'item'
// A tabela `links` é derivada do texto e sincronizada a cada salvamento.

export type EsquemaLink = 'lore' | 'personagem' | 'item';
export type DestinoTipoLink = 'no' | 'personagem' | 'item';

export type AlvoLink = {
  esquema: EsquemaLink;
  destinoTipo: DestinoTipoLink;
  id: string;
  rotulo: string;
  detalhe: string;
};

const ESQUEMA_PARA_DESTINO: Record<EsquemaLink, DestinoTipoLink> = {
  lore: 'no',
  personagem: 'personagem',
  item: 'item',
};

export const ROTULO_DESTINO: Record<DestinoTipoLink, string> = {
  no: 'Lore',
  personagem: 'Personagem',
  item: 'Item',
};

// ---------- índice local de alvos (carregado uma vez, filtro local) ----------

type NoIndice = Pick<NoLore, 'id' | 'titulo' | 'pai_id' | 'tipo'>;
type PersonagemIndice = { id: string; nome: string; tipo: string };
type ItemIndice = { id: string; nome: string };

// Monta o índice de alvos a partir das listas já carregadas. O RLS de cada
// tabela já limita o que o usuário pode ver: o mestre recebe tudo; o
// jogador recebe só nós liberados, PCs, NPCs liberados e os próprios itens.
export function montarIndiceLink(
  nos: readonly NoIndice[],
  personagens: readonly PersonagemIndice[],
  itens: readonly ItemIndice[],
): AlvoLink[] {
  const indice: AlvoLink[] = [];
  for (const no of nos) {
    indice.push({
      esquema: 'lore',
      destinoTipo: 'no',
      id: no.id,
      rotulo: no.titulo,
      detalhe: `${no.tipo === 'pasta' ? 'Pasta' : 'Doc'} · ${caminhoDoNo(no as NoLore, nos as NoLore[])}`,
    });
  }
  for (const p of personagens) {
    indice.push({
      esquema: 'personagem',
      destinoTipo: 'personagem',
      id: p.id,
      rotulo: p.nome,
      detalhe: p.tipo === 'NPC' ? 'NPC' : 'PC',
    });
  }
  for (const item of itens) {
    indice.push({
      esquema: 'item',
      destinoTipo: 'item',
      id: item.id,
      rotulo: item.nome,
      detalhe: `Item · ${item.id}`,
    });
  }
  return indice;
}

// Busca no índice: casa em qualquer parte do rótulo ou do detalhe,
// sem diferenciar maiúsculas. Máximo de resultados para a lista.
export function buscarNoIndice(indice: readonly AlvoLink[], texto: string, limite = 12): AlvoLink[] {
  const busca = texto.trim().toLowerCase();
  if (!busca) return indice.slice(0, limite);
  return indice
    .filter(
      (alvo) =>
        alvo.rotulo.toLowerCase().includes(busca) ||
        alvo.detalhe.toLowerCase().includes(busca),
    )
    .slice(0, limite);
}

// Carrega o índice completo respeitando o RLS de cada tabela.
export async function buscarAlvosLink(): Promise<AlvoLink[]> {
  const [nos, personagens, itens] = await Promise.all([
    supabase.from('nos_lore').select('id, titulo, pai_id, tipo'),
    supabase.from('personagens').select('id, nome, tipo'),
    supabase.from('itens').select('id, nome'),
  ]);
  if (nos.error) throw nos.error;
  if (personagens.error) throw personagens.error;
  if (itens.error) throw itens.error;
  return montarIndiceLink(
    nos.data ?? [],
    personagens.data ?? [],
    itens.data ?? [],
  );
}

// ---------- gravação e leitura do texto ----------

const RE_LINK = /\[([^\]]*)\]\((lore|personagem|item):([^\s)]+)\)/g;

// Extrai os destinos linkados de um texto markdown, sem repetição.
export function extrairLinks(conteudo: string): { destinoTipo: DestinoTipoLink; destinoId: string }[] {
  const vistos = new Set<string>();
  const alvos: { destinoTipo: DestinoTipoLink; destinoId: string }[] = [];
  for (const achado of conteudo.matchAll(RE_LINK)) {
    const esquema = achado[2] as EsquemaLink;
    const destinoTipo = ESQUEMA_PARA_DESTINO[esquema];
    const destinoId = achado[3];
    const chave = `${destinoTipo}:${destinoId}`;
    if (!vistos.has(chave)) {
      vistos.add(chave);
      alvos.push({ destinoTipo, destinoId });
    }
  }
  return alvos;
}

// Monta o markdown de um link para um alvo do índice.
export function markdownDoLink(alvo: AlvoLink): string {
  return `[${alvo.rotulo}](${alvo.esquema}:${alvo.id})`;
}

// Sincroniza a tabela `links` com o texto: apaga as linhas da origem e
// reinsere uma por destino encontrado. A RLS decide quem pode escrever.
export async function sincronizarLinks(
  origemTipo: 'no' | 'entrada' | 'anotacao' | 'maestria' | 'guia',
  origemId: string,
  conteudo: string,
): Promise<void> {
  const { error: erroDelete } = await supabase
    .from('links')
    .delete()
    .eq('origem_tipo', origemTipo)
    .eq('origem_id', origemId);
  if (erroDelete) throw erroDelete;

  const alvos = extrairLinks(conteudo);
  if (alvos.length === 0) return;
  const { error: erroInsert } = await supabase.from('links').insert(
    alvos.map((alvo) => ({
      origem_tipo: origemTipo,
      origem_id: origemId,
      destino_tipo: alvo.destinoTipo,
      destino_id: alvo.destinoId,
    })),
  );
  if (erroInsert) throw erroInsert;
}

// --- Exibição dos links (spec 7.8, F6.5) ---

export type StatusLink = 'visivel' | 'oculto' | 'removido';

export interface ResolucaoLink {
  status: StatusLink;
  nome: string | null;
}

// Chama o RPC security definer que aplica as regras de leitura de cada tipo
// de destino e devolve nome só quando o conteúdo é visível ao usuário atual.
export async function resolverLink(esquema: EsquemaLink, id: string): Promise<ResolucaoLink> {
  const tipo = esquema === 'item' ? 'item' : esquema === 'personagem' ? 'personagem' : 'no';
  const { data, error } = await supabase.rpc('resolver_link', { p_tipo: tipo, p_id: id });
  if (error) throw error;
  const resposta = data as { status?: string; nome?: string | null } | null;
  if (!resposta || !['visivel', 'oculto', 'removido'].includes(resposta.status ?? '')) {
    return { status: 'removido', nome: null };
  }
  return { status: resposta.status as StatusLink, nome: resposta.nome ?? null };
}

// Origens que referenciam um nó da lore, já filtradas pelo RLS de `links`:
// só entram textos que o usuário atual pode ver. Devolve nomes legíveis.
export async function buscarReferencias(noId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('links')
    .select('origem_tipo, origem_id')
    .eq('destino_tipo', 'no')
    .eq('destino_id', noId);
  if (error) throw error;

  const nomes = new Set<string>();
  const porTipo = new Map<string, Set<string>>();
  for (const link of data ?? []) {
    const conjunto = porTipo.get(link.origem_tipo) ?? new Set<string>();
    conjunto.add(link.origem_id);
    porTipo.set(link.origem_tipo, conjunto);
  }

  const nosIds = porTipo.get('no');
  if (nosIds?.size) {
    const { data: nos } = await supabase.from('nos_lore').select('titulo').in('id', [...nosIds]);
    for (const no of nos ?? []) nomes.add(`documento "${no.titulo}"`);
  }
  const entradasIds = porTipo.get('entrada');
  if (entradasIds?.size) {
    const { data: entradas } = await supabase.from('entradas').select('titulo').in('id', [...entradasIds]);
    for (const entrada of entradas ?? []) nomes.add(`entrada "${entrada.titulo}"`);
  }
  const anotacoesIds = porTipo.get('anotacao');
  if (anotacoesIds?.size) {
    const { data: fichas } = await supabase.from('personagens').select('nome').in('id', [...anotacoesIds]);
    for (const ficha of fichas ?? []) nomes.add(`anotação de ${ficha.nome}`);
  }
  const maestriasIds = porTipo.get('maestria');
  if (maestriasIds?.size) {
    const { data: maestrias } = await supabase
      .from('maestrias_personagem')
      .select('nome')
      .in('id', [...maestriasIds]);
    for (const maestria of maestrias ?? []) nomes.add(`maestria ${maestria.nome}`);
  }
  const guiasIds = porTipo.get('guia');
  if (guiasIds?.size) {
    const { data: guias } = await supabase.from('guias_sessao').select('titulo').in('id', [...guiasIds]);
    for (const guia of guias ?? []) nomes.add(`guia "${guia.titulo}"`);
  }
  return [...nomes];
}

// Documentos da lore que citam um PC (spec 7.8): só os que o usuário vê.
export async function buscarCitadoEm(personagemId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('links')
    .select('origem_id')
    .eq('destino_tipo', 'personagem')
    .eq('destino_id', personagemId)
    .eq('origem_tipo', 'no');
  if (error) throw error;

  const ids = [...new Set((data ?? []).map((link) => link.origem_id))];
  if (ids.length === 0) return [];
  const { data: nos } = await supabase.from('nos_lore').select('titulo').in('id', ids);
  return (nos ?? []).map((no) => no.titulo);
}

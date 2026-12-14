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

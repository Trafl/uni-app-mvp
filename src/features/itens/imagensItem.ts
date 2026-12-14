import { supabase } from '../../shared/supabase';
import {
  buscarMidiasPorIds,
  criarUrlImagemCompleta,
  criarUrlMiniatura,
} from '../imagens/bibliotecaImagens';

export type ImagemItem = {
  midiaId: string;
  nome: string;
  url: string | null;
};

// Imagens dos itens de uma ficha em lote (spec 6.8): itens.midia_id aponta
// para a mídia; midia_referencias (sincronizada por trigger) controla a
// visibilidade — imagem de item oculto de NPC não é liberada ao jogador.
export async function buscarImagensItens(
  itens: readonly { id: string; midia_id: string | null }[],
): Promise<Map<string, ImagemItem>> {
  const idsMidia = [...new Set(itens.map((i) => i.midia_id).filter((id): id is string => Boolean(id)))];
  const resultado = new Map<string, ImagemItem>();
  if (idsMidia.length === 0) return resultado;

  const midias = await buscarMidiasPorIds(idsMidia);
  const porId = new Map(midias.map((midia) => [midia.id, midia]));

  await Promise.all(
    itens.map(async (item) => {
      if (!item.midia_id) return;
      const midia = porId.get(item.midia_id);
      if (!midia) return;
      let url: string | null = null;
      try {
        url = (await criarUrlMiniatura(midia)) ?? (await criarUrlImagemCompleta(midia));
      } catch {
        url = null;
      }
      resultado.set(item.id, { midiaId: midia.id, nome: midia.nome, url });
    }),
  );
  return resultado;
}

// Troca ou remove a imagem do item (spec 6.8): update direto em itens.midia_id;
// o RLS limita ao dono da ficha e ao mestre, e o trigger sincroniza a
// referência — a mídia anterior permanece na biblioteca.
export async function definirImagemItem(itemId: string, midiaId: string | null): Promise<void> {
  const { data, error } = await supabase
    .from('itens')
    .update({ midia_id: midiaId })
    .eq('id', itemId)
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Sem permissão para alterar a imagem deste item.');
}

import { supabase } from '../../shared/supabase';
import { listarVinculos } from './familiares';

export type RelacaoFicha = {
  id: string;
  alvoId: string;
  alvoNome: string;
  alvoTipo: 'PC' | 'NPC';
  alvoAtivo: boolean;
  afinidade: number;
  notaCurta: string | null;
  /** O alvo está ligado a este personagem (spec 5.14). */
  familiar: boolean;
};

export type AlvoRelacao = {
  id: string;
  nome: string;
  tipo: 'PC' | 'NPC';
  ativo: boolean;
};

// O RLS já devolve só os alvos que o jogador pode ver: PCs (só o nome importa)
// e NPCs liberados. Para o mestre, tudo.
export async function listarAlvosRelacao(personagemId: string): Promise<AlvoRelacao[]> {
  const { data, error } = await supabase
    .from('personagens')
    .select('id, nome, tipo, ativo')
    .neq('id', personagemId)
    .order('nome');
  if (error) throw error;
  return (data ?? []).map((p) => ({ id: p.id, nome: p.nome, tipo: p.tipo as 'PC' | 'NPC', ativo: p.ativo }));
}

export async function buscarRelacoesFicha(personagemId: string): Promise<RelacaoFicha[]> {
  const { data: relacoes, error } = await supabase
    .from('relacoes')
    .select('id, alvo_id, afinidade, nota_curta')
    .eq('personagem_id', personagemId)
    .order('id');

  if (error) throw error;
  const lista = relacoes ?? [];
  if (lista.length === 0) return [];

  const [{ data: alvos, error: erroAlvos }, vinculos] = await Promise.all([
    supabase
      .from('personagens')
      .select('id, nome, tipo, ativo')
      .in('id', lista.map((relacao) => relacao.alvo_id)),
    listarVinculos(),
  ]);

  if (erroAlvos) throw erroAlvos;
  const porId = new Map((alvos ?? []).map((alvo) => [alvo.id, alvo]));

  return lista
    .map((relacao) => {
      const alvo = porId.get(relacao.alvo_id);
      if (!alvo) return null;
      return {
        id: relacao.id,
        alvoId: relacao.alvo_id,
        alvoNome: alvo.nome,
        alvoTipo: alvo.tipo as 'PC' | 'NPC',
        alvoAtivo: alvo.ativo,
        afinidade: relacao.afinidade,
        notaCurta: relacao.nota_curta,
        familiar: vinculos.get(relacao.alvo_id) === personagemId,
      };
    })
    .filter((relacao): relacao is RelacaoFicha => relacao !== null);
}

export async function adicionarRelacao(
  personagemId: string,
  alvoId: string,
  afinidade: number,
  notaCurta: string,
): Promise<void> {
  const { error } = await supabase.from('relacoes').insert({
    personagem_id: personagemId,
    alvo_id: alvoId,
    afinidade,
    nota_curta: notaCurta.trim() || null,
  });
  if (error) throw error;
}

export async function atualizarRelacao(
  id: string,
  campos: { afinidade?: number; notaCurta?: string | null },
): Promise<void> {
  const { error } = await supabase
    .from('relacoes')
    .update({
      ...(campos.afinidade !== undefined ? { afinidade: campos.afinidade } : {}),
      ...(campos.notaCurta !== undefined ? { nota_curta: campos.notaCurta?.trim() || null } : {}),
    })
    .eq('id', id);
  if (error) throw error;
}

export async function removerRelacao(id: string): Promise<void> {
  const { error } = await supabase.from('relacoes').delete().eq('id', id);
  if (error) throw error;
}

import { supabase } from '../../shared/supabase';

export async function buscarPoderTotal(personagemId: string): Promise<number | null> {
  const { data, error } = await supabase.rpc('poder_total', { p_personagem: personagemId });
  if (error) throw error;
  return data;
}

// p_referencia é opcional: o jogador usa sempre o próprio PC ativo (o banco
// ignora o parâmetro); o mestre informa o PC de referência da comparação.
export async function buscarCorAmeaca(
  personagemId: string,
  referenciaId?: string | null,
): Promise<number | null> {
  const { data, error } = await supabase.rpc('cor_ameaca', {
    p_alvo: personagemId,
    p_referencia: referenciaId ?? undefined,
  });
  if (error) throw error;
  return data;
}

export type PcReferencia = {
  id: string;
  nome: string;
  ativo: boolean;
};

// PCs que podem servir de referência para o mestre (spec 5.8: qualquer PC).
export async function listarPcsReferencia(): Promise<PcReferencia[]> {
  const { data, error } = await supabase
    .from('personagens')
    .select('id, nome, ativo')
    .eq('tipo', 'PC')
    .order('nome');
  if (error) throw error;
  return (data ?? []).map((p) => ({ id: p.id, nome: p.nome, ativo: p.ativo }));
}

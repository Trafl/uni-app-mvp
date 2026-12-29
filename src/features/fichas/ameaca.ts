import { supabase } from '../../shared/supabase';
import { buscarPcAtivo } from './pcAtivo';

export async function buscarPoderTotal(personagemId: string): Promise<number | null> {
  const { data, error } = await supabase.rpc('poder_total', { p_personagem: personagemId });
  if (error) throw error;
  return data;
}

// O nível, de 1 a 7 (faixaAmeaca.ts). p_referencia é opcional: o jogador usa sempre o próprio PC ativo (o banco
// ignora o parâmetro); o mestre informa o PC de referência da comparação.
export async function buscarNivelAmeaca(
  personagemId: string,
  referenciaId?: string | null,
): Promise<number | null> {
  const { data, error } = await supabase.rpc('nivel_ameaca', {
    p_alvo: personagemId,
    p_referencia: referenciaId ?? undefined,
  });
  if (error) throw error;
  return data;
}

// O Poder total com que a legenda faz as contas: o do PC ativo de quem joga. O
// mestre informa o PC de referência e não passa por aqui.
export async function buscarMeuPoder(): Promise<number | null> {
  const { data } = await supabase.auth.getSession();
  const email = data.session?.user.email;
  const pc = email ? await buscarPcAtivo(email) : null;
  return pc ? buscarPoderTotal(pc.id) : null;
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

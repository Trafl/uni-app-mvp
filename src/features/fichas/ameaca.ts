import { supabase } from '../../shared/supabase';

export async function buscarPoderTotal(personagemId: string): Promise<number | null> {
  const { data, error } = await supabase.rpc('poder_total', { p_personagem: personagemId });
  if (error) throw error;
  return data;
}

export async function buscarCorAmeaca(personagemId: string): Promise<number | null> {
  const { data, error } = await supabase.rpc('cor_ameaca', { p_alvo: personagemId });
  if (error) throw error;
  return data;
}

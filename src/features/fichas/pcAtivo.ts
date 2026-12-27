import type { Database } from '../../tipos/database';
import { supabase } from '../../shared/supabase';

export type PcAtivo = Pick<Database['public']['Tables']['personagens']['Row'], 'id' | 'nome'>;

export async function buscarPcAtivo(email: string): Promise<PcAtivo | null> {
  const { data, error } = await supabase
    .from('personagens')
    .select('id, nome')
    .eq('tipo', 'PC')
    .eq('dono_email', email.toLowerCase())
    .eq('ativo', true)
    .maybeSingle();

  if (error) throw error;
  return data;
}

// Todos os PCs da pessoa, vivos ou arquivados. Consulta à parte para as listas
// não trazerem o e-mail do dono dos PCs dos outros.
export async function listarIdsMeusPcs(email: string): Promise<Set<string>> {
  const { data, error } = await supabase
    .from('personagens')
    .select('id')
    .eq('tipo', 'PC')
    .eq('dono_email', email.toLowerCase());

  if (error) throw error;
  return new Set((data ?? []).map((pc) => pc.id));
}

export async function criarPc(email: string, nome: string): Promise<PcAtivo> {
  const nomeTratado = nome.trim();
  if (!nomeTratado) throw new Error('Informe o nome do personagem.');

  const { data, error } = await supabase
    .from('personagens')
    .insert({ tipo: 'PC', dono_email: email.toLowerCase(), nome: nomeTratado })
    .select('id, nome')
    .single();

  if (error) throw error;
  return data;
}

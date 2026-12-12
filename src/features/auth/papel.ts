import { supabase } from '../../shared/supabase';

export type Papel = 'mestre' | 'jogador';

// Aceita só os dois papéis válidos do banco (enum papel_usuario).
export function interpretarPapel(valor: unknown): Papel | null {
  return valor === 'mestre' || valor === 'jogador' ? valor : null;
}

// Lê a própria linha de usuarios_autorizados (RLS: cada um lê a própria linha).
// Devolve null se o e-mail não estiver cadastrado.
export async function buscarPapel(email: string): Promise<Papel | null> {
  const { data, error } = await supabase
    .from('usuarios_autorizados')
    .select('papel')
    .eq('email', email.toLowerCase())
    .maybeSingle();
  if (error) throw error;
  return interpretarPapel(data?.papel);
}

import { supabase } from '../../shared/supabase';

export async function cadastrarJogador(email: string): Promise<string> {
  const emailNormalizado = email.trim().toLowerCase();
  if (!emailNormalizado) throw new Error('Informe o e-mail do jogador.');

  const { error } = await supabase
    .from('usuarios_autorizados')
    .insert({ email: emailNormalizado, papel: 'jogador' });

  if (error) {
    if (error.code === '23505') throw new Error('Esse e-mail já está cadastrado.');
    throw error;
  }

  return emailNormalizado;
}

import { supabase } from '../../shared/supabase';

export type FichaPcResumo = {
  id: string;
  nome: string;
  ativo: boolean;
  donoEmail: string;
};

export type JogadorAutorizado = {
  email: string;
};

export function dividirFichasPorAtivo(fichas: readonly FichaPcResumo[]) {
  return {
    ativas: fichas.filter((ficha) => ficha.ativo),
    arquivadas: fichas.filter((ficha) => !ficha.ativo),
  };
}

export async function listarFichasPc(): Promise<FichaPcResumo[]> {
  const { data, error } = await supabase
    .from('personagens')
    .select('id, nome, ativo, dono_email')
    .eq('tipo', 'PC')
    .order('nome');

  if (error) throw error;
  return (data ?? []).map((linha) => ({
    id: linha.id,
    nome: linha.nome,
    ativo: linha.ativo,
    donoEmail: linha.dono_email ?? '',
  }));
}

export async function listarJogadores(): Promise<JogadorAutorizado[]> {
  const { data, error } = await supabase
    .from('usuarios_autorizados')
    .select('email')
    .eq('papel', 'jogador')
    .order('email');

  if (error) throw error;
  return (data ?? []).map((linha) => ({ email: linha.email }));
}

export async function criarPcPara(donoEmail: string, nome: string): Promise<FichaPcResumo> {
  const nomeTratado = nome.trim();
  const donoTratado = donoEmail.trim().toLowerCase();
  if (!nomeTratado) throw new Error('Informe o nome do personagem.');
  if (!donoTratado) throw new Error('Escolha o jogador dono da ficha.');

  const { data, error } = await supabase
    .from('personagens')
    .insert({ tipo: 'PC', dono_email: donoTratado, nome: nomeTratado })
    .select('id, nome, ativo, dono_email')
    .single();

  if (error) throw error;
  return {
    id: data.id,
    nome: data.nome,
    ativo: data.ativo,
    donoEmail: data.dono_email ?? '',
  };
}

export async function marcarMortePc(personagemId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('marcar_morte_pc', { p_personagem: personagemId });
  if (error) throw error;
  return data;
}

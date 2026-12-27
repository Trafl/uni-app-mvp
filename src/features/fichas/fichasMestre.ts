import { supabase } from '../../shared/supabase';

export type FichaPcResumo = {
  id: string;
  nome: string;
  ativo: boolean;
  donoEmail: string;
  /** Itens na ficha. */
  itens: number;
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

export function itensNaFicha(itens: number): string {
  if (itens === 0) return 'Sem itens na ficha';
  return itens === 1 ? '1 item na ficha' : `${itens} itens na ficha`;
}

export function itensVoltaram(itens: number): string {
  return itens === 1 ? 'O item voltou ao armazém.' : `Os ${itens} itens voltaram ao armazém.`;
}

export async function listarFichasPc(): Promise<FichaPcResumo[]> {
  const { data, error } = await supabase
    .from('personagens')
    .select('id, nome, ativo, dono_email, itens(count)')
    .eq('tipo', 'PC')
    .order('nome');

  if (error) throw error;
  return (data ?? []).map((linha) => ({
    id: linha.id,
    nome: linha.nome,
    ativo: linha.ativo,
    donoEmail: linha.dono_email ?? '',
    itens: linha.itens[0]?.count ?? 0,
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
    itens: 0,
  };
}

export async function contarItensPc(personagemId: string): Promise<number> {
  const { count, error } = await supabase
    .from('itens')
    .select('id', { count: 'exact', head: true })
    .eq('personagem_id', personagemId);
  if (error) throw error;
  return count ?? 0;
}

// Arquiva o PC e resolve os itens de uma vez (F17.1): 'retirar' manda para o
// armazém e 'deixar' mantém na ficha. Sem decisão, só vale para quem não tem
// itens. Devolve quantos itens o PC tinha.
export async function marcarMortePc(personagemId: string, itens?: 'retirar' | 'deixar'): Promise<number> {
  const { data, error } = await supabase.rpc('marcar_morte_pc_com_itens', {
    p_personagem: personagemId,
    p_itens: itens,
  });
  if (error) throw error;
  return data;
}

// O banco recusa se o jogador já tiver outro PC ativo.
export async function desarquivarPc(personagemId: string): Promise<void> {
  const { error } = await supabase.rpc('desarquivar_pc', { p_personagem: personagemId });
  if (error) throw error;
}

// Só PC arquivado. Devolve quantos itens voltaram ao armazém.
export async function apagarPc(personagemId: string): Promise<number> {
  const { data, error } = await supabase.rpc('apagar_pc', { p_personagem: personagemId });
  if (error) throw error;
  return data;
}

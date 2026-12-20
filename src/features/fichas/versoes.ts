import { supabase } from '../../shared/supabase';
import { descartarLeiturasFicha } from './leiturasFicha';

export type VersaoFicha = {
  id: string;
  nome: string | null;
  criadoEm: string;
};

export async function listarVersoes(personagemId: string): Promise<VersaoFicha[]> {
  const { data, error } = await supabase
    .from('fichas_versoes')
    .select('id, nome, criado_em')
    .eq('personagem_id', personagemId)
    .order('criado_em', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((linha) => ({
    id: linha.id,
    nome: linha.nome,
    criadoEm: linha.criado_em,
  }));
}

export async function salvarVersao(personagemId: string, nome: string): Promise<void> {
  const { error } = await supabase.rpc('salvar_versao', {
    p_personagem: personagemId,
    p_nome: nome.trim() || undefined,
  });
  if (error) throw error;
}

export async function restaurarVersao(versaoId: string): Promise<void> {
  descartarLeiturasFicha();
  const { error } = await supabase.rpc('restaurar_versao', { p_versao: versaoId });
  if (error) throw error;
}

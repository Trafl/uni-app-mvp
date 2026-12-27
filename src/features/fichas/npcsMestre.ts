import { supabase } from '../../shared/supabase';
import { listarVinculos } from './familiares';

export type NpcResumo = {
  id: string;
  nome: string;
  liberadoAoJogador: boolean;
};

// Quem está ligado a alguém fica na pílula Familiares (spec 5.14).
export async function listarNpcs(): Promise<NpcResumo[]> {
  const [{ data, error }, vinculos] = await Promise.all([
    supabase.from('personagens').select('id, nome, liberado_ao_jogador').eq('tipo', 'NPC').order('nome'),
    listarVinculos(),
  ]);

  if (error) throw error;
  return (data ?? []).filter((linha) => !vinculos.has(linha.id)).map((linha) => ({
    id: linha.id,
    nome: linha.nome,
    liberadoAoJogador: linha.liberado_ao_jogador,
  }));
}

export async function criarNpc(nome: string): Promise<NpcResumo> {
  const nomeTratado = nome.trim();
  if (!nomeTratado) throw new Error('Informe o nome do NPC.');

  const { data, error } = await supabase
    .from('personagens')
    .insert({ tipo: 'NPC', nome: nomeTratado })
    .select('id, nome, liberado_ao_jogador')
    .single();

  if (error) throw error;
  return {
    id: data.id,
    nome: data.nome,
    liberadoAoJogador: data.liberado_ao_jogador,
  };
}

export async function apagarNpc(personagemId: string): Promise<void> {
  const { error } = await supabase.from('personagens').delete().eq('id', personagemId);
  if (error) throw error;
}

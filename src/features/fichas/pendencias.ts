import { supabase } from '../../shared/supabase';

export type PendenciaMestre = {
  id: string;
  tipo: string;
  personagemId: string;
  personagemNome: string;
  criadoEm: string;
};

const ROTULOS_TIPO: Record<string, string> = {
  itens_pc_arquivado: 'Itens de PC arquivado',
};

export function rotuloPendencia(tipo: string): string {
  return ROTULOS_TIPO[tipo] ?? tipo;
}

export async function buscarPendenciasAbertas(): Promise<PendenciaMestre[]> {
  const { data, error } = await supabase
    .from('pendencias_mestre')
    .select('id, tipo, personagem_id, criado_em, personagens(nome)')
    .is('resolvido_em', null)
    .order('criado_em', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((linha) => {
    const personagem = Array.isArray(linha.personagens) ? linha.personagens[0] : linha.personagens;
    return {
      id: linha.id,
      tipo: linha.tipo,
      personagemId: linha.personagem_id,
      personagemNome: personagem?.nome ?? 'Personagem',
      criadoEm: linha.criado_em,
    };
  });
}

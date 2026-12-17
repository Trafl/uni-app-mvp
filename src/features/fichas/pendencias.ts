import { supabase } from '../../shared/supabase';

export type PendenciaMestre = {
  id: string;
  tipo: string;
  personagemId: string;
  personagemNome: string;
  criadoEm: string;
  // Itens ainda na ficha arquivada (só para tipo 'itens_pc_arquivado').
  quantidadeItens: number;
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
  const pendencias = (data ?? []).map((linha) => {
    const personagem = Array.isArray(linha.personagens) ? linha.personagens[0] : linha.personagens;
    return {
      id: linha.id,
      tipo: linha.tipo,
      personagemId: linha.personagem_id,
      personagemNome: personagem?.nome ?? 'Personagem',
      criadoEm: linha.criado_em,
      quantidadeItens: 0,
    };
  });

  // Conta os itens de cada ficha pendente (spec 6.9: o aviso mostra a quantidade).
  const ids = pendencias.map((p) => p.personagemId);
  if (ids.length > 0) {
    const { data: itens, error: erroItens } = await supabase
      .from('itens')
      .select('personagem_id')
      .in('personagem_id', ids);
    if (erroItens) throw erroItens;
    const contagem = new Map<string, number>();
    for (const item of itens ?? []) {
      if (item.personagem_id) {
        contagem.set(item.personagem_id, (contagem.get(item.personagem_id) ?? 0) + 1);
      }
    }
    for (const pendencia of pendencias) {
      pendencia.quantidadeItens = contagem.get(pendencia.personagemId) ?? 0;
    }
  }
  return pendencias;
}

// Decisão do mestre sobre itens de PC arquivado (spec 6.9):
// 'retirar' volta ao armazém; 'deixar' mantém na ficha arquivada.
export async function decidirPendenciaItens(
  pendenciaId: string,
  decisao: 'retirar' | 'deixar',
): Promise<void> {
  const { error } = await supabase.rpc('decidir_pendencia_itens', {
    p_pendencia: pendenciaId,
    p_decisao: decisao,
  });
  if (error) throw error;
}

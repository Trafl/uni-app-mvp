import type { Database } from '../../tipos/database';
import { supabase } from '../../shared/supabase';

export type ParteFichaPc =
  | 'nome'
  | 'nivel_ameaca'
  | 'atributos'
  | 'imagens'
  | 'secoes'
  | 'anotacoes'
  | 'maestrias'
  | 'pericias'
  | 'itens';

export type LiberacaoPcJogador = {
  personagemId: string;
  jogadorEmail: string;
  partes: Record<ParteFichaPc, boolean>;
};

const COLUNAS =
  'personagem_id, jogador_email, nome, nivel_ameaca, atributos, imagens, secoes, anotacoes, maestrias, pericias, itens';

function paraLiberacaoPc(row: {
  personagem_id: string;
  jogador_email: string;
  nome: boolean;
  nivel_ameaca: boolean;
  atributos: boolean;
  imagens: boolean;
  secoes: boolean;
  anotacoes: boolean;
  maestrias: boolean;
  pericias: boolean;
  itens: boolean;
}): LiberacaoPcJogador {
  return {
    personagemId: row.personagem_id,
    jogadorEmail: row.jogador_email,
    partes: {
      nome: row.nome,
      nivel_ameaca: row.nivel_ameaca,
      atributos: row.atributos,
      imagens: row.imagens,
      secoes: row.secoes,
      anotacoes: row.anotacoes,
      maestrias: row.maestrias,
      pericias: row.pericias,
      itens: row.itens,
    },
  };
}

export async function listarLiberacoesPc(personagemId: string): Promise<LiberacaoPcJogador[]> {
  const { data, error } = await supabase
    .from('liberacoes_pc')
    .select(COLUNAS)
    .eq('personagem_id', personagemId)
    .order('jogador_email');
  if (error) throw error;
  return (data ?? []).map(paraLiberacaoPc);
}

// Lista as liberações que existem PARA o jogador atual (usado na aba Relações
// para decidir quais fichas de PC ele pode abrir).
export async function listarLiberacoesParaMim(): Promise<LiberacaoPcJogador[]> {
  const { data, error } = await supabase.from('liberacoes_pc').select(COLUNAS);
  if (error) throw error;
  return (data ?? []).map(paraLiberacaoPc);
}

export async function definirParteLiberacaoPc(
  personagemId: string,
  jogadorEmail: string,
  parte: ParteFichaPc,
  valor: boolean,
): Promise<void> {
  const patch = {
    [parte]: valor,
    atualizado_em: new Date().toISOString(),
  } as Database['public']['Tables']['liberacoes_pc']['Update'];
  const { error } = await supabase
    .from('liberacoes_pc')
    .update(patch)
    .eq('personagem_id', personagemId)
    .eq('jogador_email', jogadorEmail);
  if (error) throw error;
}

export async function concederLiberacaoPc(
  personagemId: string,
  jogadorEmail: string,
  partes: Partial<Record<ParteFichaPc, boolean>> = {},
): Promise<void> {
  const { error } = await supabase.from('liberacoes_pc').upsert(
    {
      personagem_id: personagemId,
      jogador_email: jogadorEmail,
      ...partes,
      atualizado_em: new Date().toISOString(),
    },
    { onConflict: 'personagem_id,jogador_email' },
  );
  if (error) throw error;
}

export async function revogarLiberacaoPc(
  personagemId: string,
  jogadorEmail: string,
): Promise<void> {
  const { error } = await supabase
    .from('liberacoes_pc')
    .delete()
    .eq('personagem_id', personagemId)
    .eq('jogador_email', jogadorEmail);
  if (error) throw error;
}

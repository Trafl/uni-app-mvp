import { supabase } from '../../shared/supabase';

export type CampoCabecalho = {
  id: string;
  chave: string;
  valor: string;
  ordem: number;
};

export async function buscarCamposCabecalho(personagemId: string): Promise<CampoCabecalho[]> {
  const { data, error } = await supabase
    .from('campos_cabecalho')
    .select('id, chave, valor, ordem')
    .eq('personagem_id', personagemId)
    .order('ordem')
    .order('id');

  if (error) throw error;
  return (data ?? []).map((c) => ({
    id: c.id,
    chave: c.chave,
    valor: c.valor ?? '',
    ordem: c.ordem,
  }));
}

export async function criarCampoCabecalho(personagemId: string, chave: string, valor: string): Promise<void> {
  const chaveTratada = chave.trim();
  if (!chaveTratada) throw new Error('Informe a chave do campo.');

  const { data: max, error: erroMax } = await supabase
    .from('campos_cabecalho')
    .select('ordem')
    .eq('personagem_id', personagemId)
    .order('ordem', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (erroMax) throw erroMax;

  const { error } = await supabase.from('campos_cabecalho').insert({
    personagem_id: personagemId,
    chave: chaveTratada,
    valor: valor.trim() || null,
    ordem: (max?.ordem ?? -1) + 1,
  });
  if (error) throw error;
}

export async function salvarCampoCabecalho(id: string, chave: string, valor: string): Promise<void> {
  const chaveTratada = chave.trim();
  if (!chaveTratada) throw new Error('A chave do campo não pode ficar vazia.');

  const { error } = await supabase
    .from('campos_cabecalho')
    .update({ chave: chaveTratada, valor: valor.trim() || null })
    .eq('id', id);
  if (error) throw error;
}

export async function apagarCampoCabecalho(id: string): Promise<void> {
  const { error } = await supabase.from('campos_cabecalho').delete().eq('id', id);
  if (error) throw error;
}

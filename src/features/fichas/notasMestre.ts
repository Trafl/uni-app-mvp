import { supabase } from '../../shared/supabase';

export async function buscarNotaMestre(personagemId: string): Promise<string> {
  const { data, error } = await supabase
    .from('notas_mestre')
    .select('texto_md')
    .eq('personagem_id', personagemId)
    .maybeSingle();
  if (error) throw error;
  return data?.texto_md ?? '';
}

export async function salvarNotaMestre(personagemId: string, textoMd: string): Promise<void> {
  const { error } = await supabase.from('notas_mestre').upsert(
    { personagem_id: personagemId, texto_md: textoMd },
    { onConflict: 'personagem_id' },
  );
  if (error) throw error;
}

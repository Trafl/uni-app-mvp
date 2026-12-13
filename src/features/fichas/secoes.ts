import { supabase } from '../../shared/supabase';
import type { Database } from '../../tipos/database';
import { lerCamposEntrada, validarCamposEntrada, type CampoEntrada } from './camposEntrada';
import { extrairIdsMidia } from '../texto/textoImagem';

export type Secao = Database['public']['Tables']['secoes']['Row'];
export type Entrada = Database['public']['Tables']['entradas']['Row'];
export type SecaoComEntradas = Secao & { entradas: Entrada[] };

export async function buscarSecoes(personagemId: string): Promise<SecaoComEntradas[]> {
  const { data: secoes, error: erroSecoes } = await supabase
    .from('secoes')
    .select('*')
    .eq('personagem_id', personagemId)
    .order('ordem')
    .order('id');
  if (erroSecoes) throw erroSecoes;
  if (!secoes) throw new Error('Não foi possível carregar as seções.');
  if (secoes.length === 0) return [];

  const { data: entradas, error: erroEntradas } = await supabase
    .from('entradas')
    .select('*')
    .in('secao_id', secoes.map((secao) => secao.id))
    .order('ordem')
    .order('id');
  if (erroEntradas) throw erroEntradas;
  if (!entradas) throw new Error('Não foi possível carregar as entradas.');
  entradas.forEach((entrada) => lerCamposEntrada(entrada.campos));

  return secoes.map((secao) => ({
    ...secao,
    entradas: entradas.filter((entrada) => entrada.secao_id === secao.id),
  }));
}

export async function criarSecao(personagemId: string, nome: string, ordem: number): Promise<void> {
  const nomeTratado = nome.trim();
  if (!nomeTratado) throw new Error('Informe o nome da seção.');

  const { error } = await supabase.from('secoes').insert({
    personagem_id: personagemId,
    nome: nomeTratado,
    ordem,
  });
  if (error) throw error;
}

export async function renomearSecao(id: string, nome: string): Promise<void> {
  const nomeTratado = nome.trim();
  if (!nomeTratado) throw new Error('O nome da seção não pode ficar vazio.');

  const { data, error } = await supabase
    .from('secoes')
    .update({ nome: nomeTratado })
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('A seção não foi encontrada ou não pode ser editada.');
}

export async function contarEntradas(secaoId: string): Promise<number> {
  const { count, error } = await supabase
    .from('entradas')
    .select('id', { count: 'exact', head: true })
    .eq('secao_id', secaoId);
  if (error) throw error;
  if (count === null) throw new Error('Não foi possível contar as entradas da seção.');
  return count;
}

export async function apagarSecao(id: string): Promise<void> {
  const { data, error } = await supabase.from('secoes').delete().eq('id', id).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('A seção não foi encontrada ou não pode ser apagada.');
}

export async function criarEntrada(secaoId: string, titulo: string, ordem: number): Promise<void> {
  const tituloTratado = titulo.trim();
  if (!tituloTratado) throw new Error('Informe o título da entrada.');

  const { error } = await supabase.from('entradas').insert({
    secao_id: secaoId,
    titulo: tituloTratado,
    ordem,
  });
  if (error) throw error;
}

export async function salvarEntrada(
  id: string,
  titulo: string,
  descricaoMd: string,
  campos: CampoEntrada[],
): Promise<void> {
  const tituloTratado = titulo.trim();
  if (!tituloTratado) throw new Error('O título da entrada não pode ficar vazio.');
  const camposTratados = validarCamposEntrada(campos);

  const { data, error } = await supabase
    .from('entradas')
    .update({ titulo: tituloTratado, descricao_md: descricaoMd, campos: camposTratados })
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('A entrada não foi encontrada ou não pode ser editada.');

  const { error: erroRefs } = await supabase.rpc('sincronizar_referencias_midia', {
    p_origem_tipo: 'entrada',
    p_origem_id: id,
    p_midia_ids: extrairIdsMidia(descricaoMd),
  });
  if (erroRefs) throw erroRefs;
}

export async function apagarEntrada(id: string): Promise<void> {
  const { data, error } = await supabase.from('entradas').delete().eq('id', id).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('A entrada não foi encontrada ou não pode ser apagada.');
}

export async function salvarOrdemSecoes(ids: string[]): Promise<void> {
  for (const [ordem, id] of ids.entries()) {
    const { data, error } = await supabase
      .from('secoes')
      .update({ ordem })
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Não foi possível reordenar as seções.');
  }
}

export async function salvarOrdemEntradas(ids: string[]): Promise<void> {
  for (const [ordem, id] of ids.entries()) {
    const { data, error } = await supabase
      .from('entradas')
      .update({ ordem })
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Não foi possível reordenar as entradas.');
  }
}

export function mensagemConfirmacaoApagarSecao(nome: string, totalEntradas: number): string {
  const itens = totalEntradas === 1 ? '1 entrada' : `${totalEntradas} entradas`;
  return `Apagar a seção ${nome} e suas ${itens}?`;
}

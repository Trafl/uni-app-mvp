import type { Database } from '../../tipos/database';
import { supabase } from '../../shared/supabase';

export type FlagPersonagemNpc =
  | 'liberado_ao_jogador'
  | 'nivel_ameaca_liberado'
  | 'atributos_liberados_ao_jogador';

export type ItemVisibilidade = {
  id: string;
  rotulo: string;
  visivel: boolean;
};

export type TextoVisibilidade = {
  tipo: string;
  rotulo: string;
  visivel: boolean;
};

export type LiberacaoNpc = {
  nome: boolean;
  corAmeaca: boolean;
  atributos: boolean;
  campos: ItemVisibilidade[];
  secoes: ItemVisibilidade[];
  textos: TextoVisibilidade[];
};

const ROTULOS_TEXTO: Record<string, string> = {
  anotacoes: 'Anotações',
  maestrias: 'Maestrias',
  pericias: 'Perícias',
};

export async function buscarLiberacaoNpc(personagemId: string): Promise<LiberacaoNpc> {
  const [personagem, campos, secoes, textos] = await Promise.all([
    supabase
      .from('personagens')
      .select('liberado_ao_jogador, nivel_ameaca_liberado, atributos_liberados_ao_jogador')
      .eq('id', personagemId)
      .single(),
    supabase
      .from('campos_cabecalho')
      .select('id, chave, visivel_ao_jogador')
      .eq('personagem_id', personagemId)
      .order('ordem'),
    supabase
      .from('secoes')
      .select('id, nome, visivel_ao_jogador')
      .eq('personagem_id', personagemId)
      .order('ordem'),
    supabase
      .from('textos_personagem')
      .select('tipo, visivel_ao_jogador')
      .eq('personagem_id', personagemId),
  ]);

  if (personagem.error) throw personagem.error;
  if (campos.error) throw campos.error;
  if (secoes.error) throw secoes.error;
  if (textos.error) throw textos.error;

  const p = personagem.data;
  return {
    nome: p.liberado_ao_jogador,
    corAmeaca: p.nivel_ameaca_liberado,
    atributos: p.atributos_liberados_ao_jogador,
    campos: (campos.data ?? []).map((c) => ({
      id: c.id,
      rotulo: c.chave,
      visivel: c.visivel_ao_jogador,
    })),
    secoes: (secoes.data ?? []).map((s) => ({
      id: s.id,
      rotulo: s.nome,
      visivel: s.visivel_ao_jogador,
    })),
    textos: (textos.data ?? []).map((t) => ({
      tipo: t.tipo,
      rotulo: ROTULOS_TEXTO[t.tipo] ?? t.tipo,
      visivel: t.visivel_ao_jogador,
    })),
  };
}

export async function definirFlagNpc(
  personagemId: string,
  campo: FlagPersonagemNpc,
  valor: boolean,
): Promise<void> {
  const patch: Database['public']['Tables']['personagens']['Update'] =
    campo === 'liberado_ao_jogador'
      ? { liberado_ao_jogador: valor }
      : campo === 'nivel_ameaca_liberado'
        ? { nivel_ameaca_liberado: valor }
        : { atributos_liberados_ao_jogador: valor };
  const { error } = await supabase.from('personagens').update(patch).eq('id', personagemId);
  if (error) throw error;
}

export async function definirVisibilidadeItem(
  tabela: 'campos_cabecalho' | 'secoes',
  id: string,
  visivel: boolean,
): Promise<void> {
  const { error } =
    tabela === 'campos_cabecalho'
      ? await supabase.from('campos_cabecalho').update({ visivel_ao_jogador: visivel }).eq('id', id)
      : await supabase.from('secoes').update({ visivel_ao_jogador: visivel }).eq('id', id);
  if (error) throw error;
}

export async function definirVisibilidadeTexto(
  personagemId: string,
  tipo: string,
  visivel: boolean,
): Promise<void> {
  const { error } = await supabase
    .from('textos_personagem')
    .update({ visivel_ao_jogador: visivel })
    .eq('personagem_id', personagemId)
    .eq('tipo', tipo);
  if (error) throw error;
}

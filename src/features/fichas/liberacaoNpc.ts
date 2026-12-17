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
  maestrias: ItemVisibilidade[];
  pericias: ItemVisibilidade[];
};

const ROTULOS_TEXTO: Record<string, string> = {
  anotacoes: 'Anotações',
};

export async function buscarLiberacaoNpc(personagemId: string): Promise<LiberacaoNpc> {
  const [personagem, campos, secoes, textos, maestrias, pericias] = await Promise.all([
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
      .eq('personagem_id', personagemId)
      .eq('tipo', 'anotacoes'),
    supabase
      .from('maestrias_personagem')
      .select('id, nome, visivel_ao_jogador')
      .eq('personagem_id', personagemId)
      .order('ordem'),
    supabase
      .from('pericias_personagem')
      .select('id, nome, visivel_ao_jogador')
      .eq('personagem_id', personagemId)
      .order('ordem'),
  ]);

  if (personagem.error) throw personagem.error;
  if (campos.error) throw campos.error;
  if (secoes.error) throw secoes.error;
  if (textos.error) throw textos.error;
  if (maestrias.error) throw maestrias.error;
  if (pericias.error) throw pericias.error;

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
    maestrias: (maestrias.data ?? []).map((m) => ({
      id: m.id,
      rotulo: m.nome,
      visivel: m.visivel_ao_jogador,
    })),
    pericias: (pericias.data ?? []).map((p) => ({
      id: p.id,
      rotulo: p.nome,
      visivel: p.visivel_ao_jogador,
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

export type TabelaLinhaVisivel = 'maestrias_personagem' | 'pericias_personagem';

export async function definirVisibilidadeLinha(
  tabela: TabelaLinhaVisivel,
  id: string,
  visivel: boolean,
): Promise<void> {
  const { error } = await supabase
    .from(tabela)
    .update({ visivel_ao_jogador: visivel })
    .eq('id', id);
  if (error) throw error;
}

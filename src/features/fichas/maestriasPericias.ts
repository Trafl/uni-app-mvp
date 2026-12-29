import { supabase } from '../../shared/supabase';
import { descartarLeiturasFicha } from './leiturasFicha';
import type { Database } from '../../tipos/database';
import type { CodigoAtributo } from './atributos';
import { proximoNivel, type TipoMaestria } from './regras/maestrias';
import { NIVEL_MAESTRIA_MAX } from './regras/tabelas';

export type MaestriaFicha = Database['public']['Tables']['maestrias_personagem']['Row'];
export type PericiaFicha = Database['public']['Tables']['pericias_personagem']['Row'];
export type CaminhoFicha = Database['public']['Tables']['caminhos_personagem']['Row'];

export const CAMINHOS_ENERGETICOS = [
  'manipulacao',
  'retencao',
  'liberacao',
  'ressonancia',
  'conversao',
  'vibracao',
  'retorno',
  'espaco',
  'tempo',
  'probabilidade',
  'vitalidade',
  'axioma',
] as const;

export type CaminhoCodigo = (typeof CAMINHOS_ENERGETICOS)[number];

export const ROTULO_CAMINHO: Record<CaminhoCodigo, string> = {
  manipulacao: 'Manipulação',
  retencao: 'Retenção',
  liberacao: 'Liberação',
  ressonancia: 'Ressonância',
  conversao: 'Conversão',
  vibracao: 'Vibração',
  retorno: 'Retorno',
  espaco: 'Espaço',
  tempo: 'Tempo',
  probabilidade: 'Probabilidade',
  vitalidade: 'Vitalidade',
  axioma: 'Axioma',
};

export const ROTULO_TIPO_MAESTRIA: Record<MaestriaFicha['tipo'], string> = {
  aprendizado: 'Aprendizado',
  reset: 'Reset',
};

export const ROTULO_RARIDADE: Record<MaestriaFicha['raridade'], string> = {
  comum: 'Comum',
  rara: 'Rara',
  epica: 'Épica',
  lendaria: 'Lendária',
};

export const TIPOS_MAESTRIA = ['aprendizado', 'reset'] as const;
export const RARIDADES = ['comum', 'rara', 'epica', 'lendaria'] as const;

// Texto do "próximo nível" exibido no formulário (spec 5.9).
export function textoProximoNivelMaestria(maestria: {
  tipo: TipoMaestria;
  nivel: number;
  pontos: number;
}): string {
  const p = proximoNivel(maestria);
  if (p.tipoReset) return 'Maestria de reset — sobe no próximo reset.';
  if (p.travada) {
    return `Nível máximo (${NIVEL_MAESTRIA_MAX}). Sobe quando o dado do atributo aumentar.`;
  }
  if (p.faltaParaProximo === 0) {
    return `Pontos suficientes para o nível ${p.proximoNivel}.`;
  }
  return `Próximo nível ${p.proximoNivel}: faltam ${p.faltaParaProximo} pontos (custo ${p.custoProximo}).`;
}

/** O mesmo, em poucas palavras, para o card. */
export function textoCurtoProximoNivel(maestria: { tipo: TipoMaestria; nivel: number; pontos: number }): string {
  const p = proximoNivel(maestria);
  if (p.tipoReset) return 'Sobe no próximo reset';
  if (p.travada) return 'Nível máximo';
  if (p.faltaParaProximo === 0) return `Pronta para o nível ${p.proximoNivel}`;
  return `${p.faltaParaProximo === 1 ? 'Falta 1 ponto' : `Faltam ${p.faltaParaProximo} pontos`} para o nível ${p.proximoNivel}`;
}

// ---------- maestrias ----------

export async function buscarMaestrias(personagemId: string): Promise<MaestriaFicha[]> {
  const { data, error } = await supabase
    .from('maestrias_personagem')
    .select('*')
    .eq('personagem_id', personagemId)
    .order('ordem')
    .order('criado_em');
  if (error) throw error;
  return data ?? [];
}

export type CamposMaestria = {
  nome: string;
  tipo: MaestriaFicha['tipo'];
  raridade: MaestriaFicha['raridade'];
  nivel: number;
  atributo: CodigoAtributo;
  pontos: number;
  acoes_extras: number;
  efeito_md: string;
  visivel_ao_jogador: boolean;
};

export async function criarMaestria(
  personagemId: string,
  campos: CamposMaestria,
): Promise<MaestriaFicha> {
  descartarLeiturasFicha();
  const { data: max, error: erroMax } = await supabase
    .from('maestrias_personagem')
    .select('ordem')
    .eq('personagem_id', personagemId)
    .order('ordem', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (erroMax) throw erroMax;
  const { data, error } = await supabase
    .from('maestrias_personagem')
    .insert({ ...campos, personagem_id: personagemId, ordem: (max?.ordem ?? -1) + 1 })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function atualizarMaestria(id: string, campos: Partial<CamposMaestria>): Promise<void> {
  descartarLeiturasFicha();
  const { error } = await supabase.from('maestrias_personagem').update(campos).eq('id', id);
  if (error) throw error;
}

export async function apagarMaestria(id: string): Promise<void> {
  descartarLeiturasFicha();
  const { error } = await supabase.from('maestrias_personagem').delete().eq('id', id);
  if (error) throw error;
}

export async function salvarOrdemMaestrias(ids: string[]): Promise<void> {
  for (const [ordem, id] of ids.entries()) {
    const { error } = await supabase
      .from('maestrias_personagem')
      .update({ ordem })
      .eq('id', id);
    if (error) throw error;
  }
}

// ---------- perícias ----------

export async function buscarPericias(personagemId: string): Promise<PericiaFicha[]> {
  const { data, error } = await supabase
    .from('pericias_personagem')
    .select('*')
    .eq('personagem_id', personagemId)
    .order('ordem')
    .order('criado_em');
  if (error) throw error;
  return data ?? [];
}

export type CamposPericia = {
  nome: string;
  nivel: number | null;
  atributo: CodigoAtributo | null;
  efeito_md: string;
  custo: string;
  visivel_ao_jogador: boolean;
};

export async function criarPericia(
  personagemId: string,
  campos: CamposPericia,
): Promise<PericiaFicha> {
  const { data: max, error: erroMax } = await supabase
    .from('pericias_personagem')
    .select('ordem')
    .eq('personagem_id', personagemId)
    .order('ordem', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (erroMax) throw erroMax;
  const { data, error } = await supabase
    .from('pericias_personagem')
    .insert({ ...campos, personagem_id: personagemId, ordem: (max?.ordem ?? -1) + 1 })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function atualizarPericia(id: string, campos: Partial<CamposPericia>): Promise<void> {
  const { error } = await supabase.from('pericias_personagem').update(campos).eq('id', id);
  if (error) throw error;
}

export async function apagarPericia(id: string): Promise<void> {
  const { error } = await supabase.from('pericias_personagem').delete().eq('id', id);
  if (error) throw error;
}

export async function salvarOrdemPericias(ids: string[]): Promise<void> {
  for (const [ordem, id] of ids.entries()) {
    const { error } = await supabase
      .from('pericias_personagem')
      .update({ ordem })
      .eq('id', id);
    if (error) throw error;
  }
}

// ---------- caminhos ----------

export async function buscarCaminhos(personagemId: string): Promise<CaminhoFicha[]> {
  const { data, error } = await supabase
    .from('caminhos_personagem')
    .select('*')
    .eq('personagem_id', personagemId)
    .order('ordem');
  if (error) throw error;
  return data ?? [];
}

export async function salvarCaminho(
  personagemId: string,
  caminho: CaminhoCodigo,
  campos: { nivel_dominio: number; anotacoes: string; ordem: number },
): Promise<void> {
  const { error } = await supabase.from('caminhos_personagem').upsert(
    { personagem_id: personagemId, caminho, ...campos },
    { onConflict: 'personagem_id,caminho' },
  );
  if (error) throw error;
}

export async function apagarCaminho(personagemId: string, caminho: CaminhoCodigo): Promise<void> {
  const { error } = await supabase
    .from('caminhos_personagem')
    .delete()
    .eq('personagem_id', personagemId)
    .eq('caminho', caminho);
  if (error) throw error;
}

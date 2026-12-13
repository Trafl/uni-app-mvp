import { supabase } from '../../shared/supabase';
import type { Database } from '../../tipos/database';
import { extrairIdsMidia } from '../texto/textoImagem';

export const ORDEM_TEXTOS_FICHA = ['maestrias', 'pericias', 'anotacoes'] as const;

export type TipoTextoFicha = (typeof ORDEM_TEXTOS_FICHA)[number];
export type BlocoTextoFicha = {
  texto_md: string;
  visivel_ao_jogador: boolean;
};
export type TextosFicha = Record<TipoTextoFicha, BlocoTextoFicha>;

type LinhaTextoFicha = Pick<
  Database['public']['Tables']['textos_personagem']['Row'],
  'tipo' | 'texto_md' | 'visivel_ao_jogador'
>;

const ROTULOS_TEXTOS: Record<TipoTextoFicha, string> = {
  anotacoes: 'Anotações',
  maestrias: 'Maestrias',
  pericias: 'Perícias',
};

function ehTipoTextoFicha(tipo: string): tipo is TipoTextoFicha {
  return ORDEM_TEXTOS_FICHA.some((tipoValido) => tipoValido === tipo);
}

export function rotuloTextoFicha(tipo: TipoTextoFicha): string {
  return ROTULOS_TEXTOS[tipo];
}

export function criarTextosFichaVazios(): TextosFicha {
  return {
    anotacoes: { texto_md: '', visivel_ao_jogador: false },
    maestrias: { texto_md: '', visivel_ao_jogador: false },
    pericias: { texto_md: '', visivel_ao_jogador: false },
  };
}

export function mapearTextosFicha(linhas: LinhaTextoFicha[]): TextosFicha {
  const textos = criarTextosFichaVazios();
  for (const linha of linhas) {
    if (!ehTipoTextoFicha(linha.tipo)) {
      throw new Error(`Tipo de texto de ficha inválido: ${linha.tipo}`);
    }
    textos[linha.tipo] = {
      texto_md: linha.texto_md,
      visivel_ao_jogador: linha.visivel_ao_jogador,
    };
  }
  return textos;
}

export async function buscarTextosFicha(personagemId: string): Promise<TextosFicha> {
  const { data, error } = await supabase
    .from('textos_personagem')
    .select('tipo, texto_md, visivel_ao_jogador')
    .eq('personagem_id', personagemId);
  if (error) throw error;
  if (!data) throw new Error('Não foi possível carregar os textos da ficha.');
  return mapearTextosFicha(data);
}

export async function salvarTextoFicha(
  personagemId: string,
  tipo: TipoTextoFicha,
  textoMd: string,
): Promise<void> {
  const { error } = await supabase.from('textos_personagem').upsert(
    {
      personagem_id: personagemId,
      tipo,
      texto_md: textoMd,
    },
    { onConflict: 'personagem_id,tipo' },
  );
  if (error) throw error;

  if (tipo === 'anotacoes') {
    const { error: erroRefs } = await supabase.rpc('sincronizar_referencias_midia', {
      p_origem_tipo: 'anotacao',
      p_origem_id: personagemId,
      p_midia_ids: extrairIdsMidia(textoMd),
    });
    if (erroRefs) throw erroRefs;
  }
}

import { supabase } from '../../shared/supabase';

export const CODIGOS_ATRIBUTO = ['FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR', 'ENE'] as const;

export type CodigoAtributo = (typeof CODIGOS_ATRIBUTO)[number];

export type AtributoFicha = {
  codigo: CodigoAtributo;
  valor: number;
  dado: string;
  destaque: boolean;
};

type LinhaAtributo = {
  codigo: string;
  valor: number | null;
  dado: string | null;
  destaque: boolean | null;
};

export function completarAtributos(linhas: readonly LinhaAtributo[]): AtributoFicha[] {
  const porCodigo = new Map(linhas.map((a) => [a.codigo, a]));
  return CODIGOS_ATRIBUTO.map((codigo) => {
    const linha = porCodigo.get(codigo);
    return {
      codigo,
      valor: linha?.valor ?? 0,
      dado: linha?.dado ?? '',
      destaque: linha?.destaque ?? false,
    };
  });
}

export async function buscarAtributos(personagemId: string): Promise<AtributoFicha[]> {
  const { data, error } = await supabase
    .from('atributos_personagem')
    .select('codigo, valor, dado, destaque')
    .eq('personagem_id', personagemId);

  if (error) throw error;
  return completarAtributos(data ?? []);
}

export async function salvarAtributos(
  personagemId: string,
  atributos: readonly AtributoFicha[],
): Promise<void> {
  // As nove linhas já existem (trigger); só UPDATE é permitido pelo RLS.
  const resultados = await Promise.all(
    atributos.map((a) =>
      supabase
        .from('atributos_personagem')
        .update({ valor: a.valor, dado: a.dado.trim(), destaque: a.destaque })
        .eq('personagem_id', personagemId)
        .eq('codigo', a.codigo),
    ),
  );
  const falha = resultados.find((r) => r.error)?.error;
  if (falha) throw falha;
}

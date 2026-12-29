import { supabase } from '../../shared/supabase';
import { compartilharLeitura, descartarLeiturasFicha } from './leiturasFicha';

export const CODIGOS_ATRIBUTO = ['FOR', 'CON', 'DES', 'AGI', 'INT', 'VON', 'PER', 'CAR'] as const;

export type CodigoAtributo = (typeof CODIGOS_ATRIBUTO)[number];

export const NOME_ATRIBUTO: Record<CodigoAtributo, string> = {
  FOR: 'Força',
  CON: 'Constituição',
  DES: 'Destreza',
  AGI: 'Agilidade',
  INT: 'Inteligência',
  VON: 'Vontade',
  PER: 'Percepção',
  CAR: 'Carisma',
};

export type AtributoFicha = {
  codigo: CodigoAtributo;
  valor: number;
  dado: string;
  principal: boolean;
  sacrificioPercentual: number;
};

type LinhaAtributo = {
  codigo: string;
  valor: number | null;
  dado: string | null;
  principal: boolean | null;
  sacrificio_percentual?: number | null;
};

export function completarAtributos(linhas: readonly LinhaAtributo[]): AtributoFicha[] {
  const porCodigo = new Map(linhas.map((a) => [a.codigo, a]));
  return CODIGOS_ATRIBUTO.map((codigo) => {
    const linha = porCodigo.get(codigo);
    return {
      codigo,
      valor: linha?.valor ?? 0,
      dado: linha?.dado ?? '',
      principal: linha?.principal ?? false,
      sacrificioPercentual: linha?.sacrificio_percentual ?? 0,
    };
  });
}

export function buscarAtributos(personagemId: string): Promise<AtributoFicha[]> {
  return compartilharLeitura(`atributos:${personagemId}`, async () => {
    const { data, error } = await supabase
      .from('atributos_personagem')
      .select('codigo, valor, dado, principal, sacrificio_percentual')
      .eq('personagem_id', personagemId);

    if (error) throw error;
    return completarAtributos(data ?? []);
  });
}

export async function salvarAtributos(
  personagemId: string,
  atributos: readonly AtributoFicha[],
): Promise<void> {
  descartarLeiturasFicha();
  // As oito linhas já existem (trigger); só UPDATE é permitido pelo RLS.
  const resultados = await Promise.all(
    atributos.map((a) =>
      supabase
        .from('atributos_personagem')
        .update({
          valor: a.valor,
          dado: a.dado.trim(),
          principal: a.principal,
          sacrificio_percentual: a.sacrificioPercentual,
        })
        .eq('personagem_id', personagemId)
        .eq('codigo', a.codigo),
    ),
  );
  const falha = resultados.find((r) => r.error)?.error;
  if (falha) throw falha;
}

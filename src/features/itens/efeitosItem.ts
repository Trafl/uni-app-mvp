import { supabase } from '../../shared/supabase';
import { descartarLeiturasFicha } from '../fichas/leiturasFicha';
import { ROTULOS_BONUS } from '../fichas/calculo';
import {
  ALVOS_EFEITO,
  ehAlvoAtributo,
  type AlvoEfeito,
  type TipoEfeito,
} from '../fichas/regras/efeitos';
import type { CodigoAtributo } from '../fichas/regras/tabelas';

// Efeitos de equipamento (F15.2): leitura e edição de efeitos_item. A RLS é a
// do item: quem lê o item lê os efeitos; quem edita o item edita os efeitos.

export type EfeitoItem = {
  id: string;
  itemId: string;
  alvo: AlvoEfeito;
  tipo: TipoEfeito;
  valor: number;
  ordem: number;
  // Só em CON: conta também para Vida e Estamina (spec 6.10).
  contaRecursos: boolean;
};

function comoEfeito(linha: {
  id: string;
  item_id: string;
  alvo: string;
  tipo: string;
  valor: number;
  ordem: number;
  conta_recursos: boolean;
}): EfeitoItem {
  return {
    id: linha.id,
    itemId: linha.item_id,
    alvo: linha.alvo as AlvoEfeito,
    tipo: linha.tipo === 'percentual' ? 'percentual' : 'fixo',
    valor: Number(linha.valor),
    ordem: linha.ordem,
    contaRecursos: linha.conta_recursos,
  };
}

// Efeitos de vários itens de uma vez, agrupados por item.
export async function buscarEfeitosDosItens(itemIds: readonly string[]): Promise<Map<string, EfeitoItem[]>> {
  const mapa = new Map<string, EfeitoItem[]>();
  if (itemIds.length === 0) return mapa;
  const { data, error } = await supabase
    .from('efeitos_item')
    .select('id, item_id, alvo, tipo, valor, ordem, conta_recursos')
    .in('item_id', [...itemIds])
    .order('ordem')
    .order('criado_em');
  if (error) throw error;
  for (const linha of data ?? []) {
    const efeito = comoEfeito(linha);
    mapa.set(efeito.itemId, [...(mapa.get(efeito.itemId) ?? []), efeito]);
  }
  return mapa;
}

export async function criarEfeito(
  itemId: string,
  efeito: { alvo: AlvoEfeito; tipo: TipoEfeito; valor: number; contaRecursos?: boolean },
  ordem: number,
): Promise<void> {
  descartarLeiturasFicha();
  const { error } = await supabase
    .from('efeitos_item')
    .insert({
      item_id: itemId,
      alvo: efeito.alvo,
      tipo: efeito.tipo,
      valor: efeito.valor,
      ordem,
      // O banco só aceita a marca em efeito de CON.
      conta_recursos: efeito.alvo === 'CON' && efeito.contaRecursos === true,
    });
  if (error) throw error;
}

export async function definirContaRecursos(id: string, contaRecursos: boolean): Promise<void> {
  descartarLeiturasFicha();
  const { data, error } = await supabase
    .from('efeitos_item')
    .update({ conta_recursos: contaRecursos })
    .eq('id', id)
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Sem permissão para alterar este efeito.');
}

export async function apagarEfeito(id: string): Promise<void> {
  descartarLeiturasFicha();
  const { data, error } = await supabase.from('efeitos_item').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Sem permissão para apagar este efeito.');
}

export async function definirAtributoDano(itemId: string, atributo: CodigoAtributo | null): Promise<void> {
  descartarLeiturasFicha();
  const { data, error } = await supabase
    .from('itens')
    .update({ atributo_dano: atributo })
    .eq('id', itemId)
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Sem permissão para alterar este item.');
}

// ---------- texto ----------

export function rotuloAlvo(alvo: AlvoEfeito): string {
  if (ehAlvoAtributo(alvo)) return alvo;
  if (alvo === 'dano') return 'Dano';
  return ROTULOS_BONUS[alvo];
}

export const OPCOES_ALVO: { grupo: string; alvos: AlvoEfeito[] }[] = [
  { grupo: 'Atributos', alvos: ALVOS_EFEITO.filter(ehAlvoAtributo) },
  { grupo: 'Passivos', alvos: ALVOS_EFEITO.filter((a) => !ehAlvoAtributo(a) && a !== 'dano') },
  { grupo: 'Arma', alvos: ['dano'] },
];

const SUFIXO_FIXO: Partial<Record<AlvoEfeito, string>> = {
  carga: ' kg',
  velocidade: ' m/s',
  reducao_fisica: '%',
  reducao_magica: '%',
};

function numero(valor: number): string {
  return Math.abs(valor).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

// Fixo: "+300 CON", "−2% Redução física". Percentual (sobre a base):
// "+10% de HP máximo", "+25% de Dano".
export function descreverEfeito(efeito: Pick<EfeitoItem, 'alvo' | 'tipo' | 'valor'>): string {
  const sinal = efeito.valor < 0 ? '−' : '+';
  if (efeito.tipo === 'percentual') return `${sinal}${numero(efeito.valor)}% de ${rotuloAlvo(efeito.alvo)}`;
  return `${sinal}${numero(efeito.valor)}${SUFIXO_FIXO[efeito.alvo] ?? ''} ${rotuloAlvo(efeito.alvo)}`;
}

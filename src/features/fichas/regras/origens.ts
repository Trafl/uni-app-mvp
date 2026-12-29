import type { CampoBonus } from './bonus';
import type { ParcelaEfeito } from './efeitos';
import type { CodigoAtributo } from './tabelas';

// De onde veio cada valor a mais da ficha (F17.11). A base da ficha mais as
// parcelas dá o total, antes do teto.
// - 'familiar' é da divisão de status (F17.10).
// - 'atributo' é o que subiu por um atributo que recebeu de mais de uma origem.
export type TipoOrigem = 'equipamento' | 'familiar' | 'maestria' | 'manual' | 'atributo';

export type ParcelaOrigem = {
  tipo: TipoOrigem;
  // Nulo: bônus sem nota, item que quem olha não vê, ou mais de uma origem.
  nome: string | null;
  // Só no familiar: de quem veio. Falta quando quem olha não conhece o vínculo.
  deId?: string;
  // Na unidade interna do campo (décimos em velocidade e reduções).
  quantia: number;
  // Só no efeito percentual: o número escrito no item (10 = 10%).
  percentual?: number;
  // O valor subiu porque estes atributos receberam algo.
  atributos?: CodigoAtributo[];
};

// De quais atributos sai cada campo (as ações por turno saem do dado, que
// nada muda de fora).
export const ATRIBUTOS_DO_CAMPO: Record<CampoBonus, readonly CodigoAtributo[]> = {
  hp: ['CON'],
  estamina: ['CON'],
  pm: ['INT', 'VON'],
  carga: ['FOR'],
  velocidade: ['AGI'],
  reducao_fisica: ['CON'],
  reducao_magica: ['INT', 'VON'],
  acoes_rapidas: ['DES'],
  acoes_turno: [],
};

export function somarParcelas(parcelas: readonly { quantia: number }[]): number {
  return parcelas.reduce((total, p) => total + p.quantia, 0);
}

// Uma parcela por item. Os itens que quem olha não vê (sem nome) viram uma só,
// com a soma e sem a porcentagem, no lugar do primeiro.
export function parcelasDeEquipamento(efeitos: readonly ParcelaEfeito[]): ParcelaOrigem[] {
  const escondidos = somarParcelas(efeitos.filter((e) => e.origem === null));
  const saida: ParcelaOrigem[] = [];
  let posta = false;
  for (const e of efeitos) {
    if (e.origem !== null) {
      saida.push({
        tipo: 'equipamento',
        nome: e.origem,
        quantia: e.quantia,
        ...(e.tipo === 'percentual' ? { percentual: e.valor } : {}),
      });
    } else if (!posta) {
      posta = true;
      saida.push({ tipo: 'equipamento', nome: null, quantia: escondidos });
    }
  }
  return saida.filter((p) => p.quantia !== 0);
}

// O que um campo ganhou (ou perdeu) porque os atributos dele receberam algo.
// Com uma origem só, leva o nome dela; com mais de uma, os nomes ficam no
// cartão do atributo.
export function parcelaPeloAtributo(
  quantia: number,
  fontes: readonly { codigo: CodigoAtributo; parcelas: readonly ParcelaOrigem[] }[],
): ParcelaOrigem[] {
  if (quantia === 0) return [];
  const comParcelas = fontes.filter((f) => f.parcelas.length > 0);
  const atributos = comParcelas.map((f) => f.codigo);
  const [primeira, ...outras] = comParcelas.flatMap((f) => f.parcelas);
  const mesma = outras.every((p) => p.tipo === primeira.tipo && p.nome === primeira.nome && p.deId === primeira.deId);
  return mesma
    ? [{ ...(primeira.deId ? { deId: primeira.deId } : {}), tipo: primeira.tipo, nome: primeira.nome, quantia, atributos }]
    : [{ tipo: 'atributo', nome: null, quantia, atributos }];
}

import { type ReactNode } from 'react';
import type { NomePixelArte } from '../../../ui/pixelArte';

/** Definição de um painel no registro */
export interface PainelDef {
  /** ID estável do painel (não muda) */
  id: string;
  /** Título exibido */
  titulo: string;
  /** Sub-aba à qual pertence */
  subAba: 'resumo' | 'habilidades' | 'itens' | 'anotacoes' | 'versoes';
  /** Ícone opcional */
  icone?: ReactNode;
  /** Tamanho padrão no desktop */
  tamanhoPadrao: 'S' | 'M' | 'L';
  /** Componente do painel */
  componente: React.ComponentType<PainelProps>;
  /** Se o painel requer permissão de mestre */
  apenasMestre?: boolean;
  /** Se o painel só aparece para NPC */
  apenasNPC?: boolean;
  /** Se o painel só aparece para PC */
  apenasPC?: boolean;
  /** Ordem padrão dentro da sub-aba */
  ordemPadrao: number;
}

/** Props passadas para todos os painéis */
export interface PainelProps {
  /** ID do personagem */
  personagemId: string;
  /** Tipo de personagem */
  tipoPersonagem: 'PC' | 'NPC';
  /** Papel do usuário */
  papel: 'jogador' | 'mestre';
  /** Email do usuário */
  email: string;
  /** Callback quando o painel solicita recarregar (ex: após salvar) */
  onRecarregar?: () => void;
  /**
   * Contador que sobe a cada onRecarregar (salvar em outro painel, restaurar
   * versão). Painéis que buscam dados usam como dependência para buscar de novo.
   */
  recarga?: number;
  /** Referência de ameaça do mestre (para NPCs) */
  referenciaAmeacaId?: string;
  /** Callback para mudar a referência de ameaça */
  onReferenciaAmeacaChange?: (id: string) => void;
}

/** Layout de um painel (persistido por usuário) */
export interface PainelLayout {
  id: string;
  ordem: number;
  tamanho: 'S' | 'M' | 'L';
  recolhido: boolean;
}

/** Layout completo de uma sub-aba */
export interface SubAbaLayout {
  subAba: 'resumo' | 'habilidades' | 'itens' | 'anotacoes' | 'versoes';
  painis: PainelLayout[];
}

/** Tamanhos de grade por breakpoint */
export const TAMANHO_COLUNAS = {
  S: { desktop: 4, tablet: 3, mobile: 1 },
  M: { desktop: 6, tablet: 6, mobile: 1 },
  L: { desktop: 12, tablet: 6, mobile: 1 },
} as const;

import { PainelRecursos } from './PainelRecursos';
import { PainelAtributos } from './PainelAtributos';
import { PainelPassivos } from './PainelPassivos';
import { PainelBonus } from './PainelBonus';
import { PainelEnergia } from './PainelEnergia';
import { PainelCaminhos } from './PainelCaminhos';
import { PainelMaestrias } from './PainelMaestrias';
import { PainelPericias } from './PainelPericias';
import { PainelItens } from './PainelItens';
import { PainelEquipamentos } from './PainelEquipamentos';
import { PainelAnotacoes } from './PainelAnotacoes';
import { PainelVersoes } from './PainelVersoes';

/** Registro de todos os painéis disponíveis */
export const REGISTRO_PAINEIS: PainelDef[] = [
  // --- SUB-ABA: RESUMO ---
  {
    id: 'recursos',
    titulo: 'Recursos',
    subAba: 'resumo',
    tamanhoPadrao: 'M',
    ordemPadrao: 1,
    componente: PainelRecursos,
  },
  {
    id: 'atributos',
    titulo: 'Atributos',
    subAba: 'resumo',
    tamanhoPadrao: 'L',
    ordemPadrao: 2,
    componente: PainelAtributos,
  },
  {
    id: 'passivos',
    titulo: 'Passivos',
    subAba: 'resumo',
    tamanhoPadrao: 'M',
    ordemPadrao: 3,
    componente: PainelPassivos,
  },
  {
    id: 'bonus',
    titulo: 'Bônus manuais',
    subAba: 'resumo',
    tamanhoPadrao: 'S',
    ordemPadrao: 4,
    componente: PainelBonus,
  },
  {
    id: 'energia',
    titulo: 'Energia',
    subAba: 'resumo',
    tamanhoPadrao: 'S',
    ordemPadrao: 5,
    componente: PainelEnergia,
  },
  // --- SUB-ABA: HABILIDADES ---
  {
    id: 'maestrias',
    titulo: 'Maestrias',
    subAba: 'habilidades',
    tamanhoPadrao: 'L',
    ordemPadrao: 1,
    componente: PainelMaestrias,
  },
  {
    id: 'pericias',
    titulo: 'Perícias',
    subAba: 'habilidades',
    tamanhoPadrao: 'M',
    ordemPadrao: 2,
    componente: PainelPericias,
  },
  {
    id: 'caminhos',
    titulo: 'Caminhos',
    subAba: 'habilidades',
    tamanhoPadrao: 'M',
    ordemPadrao: 3,
    componente: PainelCaminhos,
  },
  // --- SUB-ABA: ITENS ---
  {
    id: 'itens',
    titulo: 'Itens',
    subAba: 'itens',
    tamanhoPadrao: 'L',
    ordemPadrao: 2,
    componente: PainelItens,
  },
  {
    id: 'equipamentos',
    titulo: 'Equipamentos',
    subAba: 'itens',
    tamanhoPadrao: 'L',
    ordemPadrao: 1,
    componente: PainelEquipamentos,
  },
  // --- SUB-ABA: ANOTACOES ---
  {
    id: 'anotacoes',
    titulo: 'Anotações',
    subAba: 'anotacoes',
    tamanhoPadrao: 'M',
    ordemPadrao: 1,
    componente: PainelAnotacoes,
  },
  // --- SUB-ABA: VERSOES ---
  {
    id: 'versoes',
    titulo: 'Versões',
    subAba: 'versoes',
    tamanhoPadrao: 'M',
    ordemPadrao: 1,
    componente: PainelVersoes,
  },
];

/** Sub-abas disponíveis */
export const SUB_ABAS = [
  { id: 'resumo', rotulo: 'Resumo', icone: 'ficha', familia: 'lua' },
  { id: 'habilidades', rotulo: 'Habilidades', icone: 'habilidades', familia: 'sol' },
  { id: 'itens', rotulo: 'Itens', icone: 'itens', familia: 'sol' },
  { id: 'anotacoes', rotulo: 'Anotações', icone: 'anotacoes', familia: 'lua' },
  { id: 'versoes', rotulo: 'Versões', icone: 'versoes', familia: 'sol' },
] as const satisfies readonly { id: string; rotulo: string; icone: NomePixelArte; familia: 'sol' | 'lua' }[];

export type SubAbaId = (typeof SUB_ABAS)[number]['id'];

/** Sub-aba dos familiares (spec 5.14): fora do layout, e só quando há algum. */
export const ABA_FAMILIARES = { id: 'familiares', rotulo: 'Familiares', icone: 'familiares', familia: 'sol' } as const;

export type AbaFichaId = SubAbaId | typeof ABA_FAMILIARES.id;

/** Layout padrão para uma sub-aba (ordem e tamanho do registro) */
export function layoutPadraoSubAba(subAba: SubAbaId): PainelLayout[] {
  return REGISTRO_PAINEIS
    .filter((p) => p.subAba === subAba)
    .sort((a, b) => a.ordemPadrao - b.ordemPadrao)
    .map((p, i) => ({
      id: p.id,
      ordem: i,
      tamanho: p.tamanhoPadrao,
      recolhido: false,
    }));
}

/** Obtém painéis de uma sub-aba ordenados pelo layout */
export function obterPainelsComLayout(
  subAba: SubAbaId,
  layout: PainelLayout[],
  filtros: { tipoPersonagem: 'PC' | 'NPC'; papel: 'jogador' | 'mestre' }
): (PainelDef & { layout: PainelLayout })[] {
  const painelMap = new Map(layout.map((l) => [l.id, l]));

  return REGISTRO_PAINEIS
    .filter((p) => p.subAba === subAba)
    .filter((p) => {
      if (p.apenasMestre && filtros.papel !== 'mestre') return false;
      if (p.apenasNPC && filtros.tipoPersonagem !== 'NPC') return false;
      if (p.apenasPC && filtros.tipoPersonagem !== 'PC') return false;
      return true;
    })
    .map((p) => ({
      ...p,
      layout: painelMap.get(p.id) ?? { id: p.id, ordem: 999, tamanho: p.tamanhoPadrao, recolhido: false },
    }))
    .sort((a, b) => a.layout.ordem - b.layout.ordem);
}

/** Mescla layout salvo com o registro (adiciona painéis novos, remove órfãos) */
export function mesclarLayout(
  layoutSalvo: PainelLayout[],
  subAba: SubAbaId,
  filtros: { tipoPersonagem: 'PC' | 'NPC'; papel: 'jogador' | 'mestre' }
): PainelLayout[] {
  const painelsValidos = REGISTRO_PAINEIS
    .filter((p) => p.subAba === subAba)
    .filter((p) => {
      if (p.apenasMestre && filtros.papel !== 'mestre') return false;
      if (p.apenasNPC && filtros.tipoPersonagem !== 'NPC') return false;
      if (p.apenasPC && filtros.tipoPersonagem !== 'PC') return false;
      return true;
    })
    .map((p) => p.id);

  const salvosMap = new Map(layoutSalvo.map((l) => [l.id, l]));
  const resultado: PainelLayout[] = [];

  // Painéis do registro que têm layout salvo
  for (const id of painelsValidos) {
    const salvo = salvosMap.get(id);
    if (salvo) {
      resultado.push({ ...salvo, ordem: resultado.length });
    } else {
      const def = REGISTRO_PAINEIS.find((p) => p.id === id);
      resultado.push({ id, ordem: resultado.length, tamanho: def?.tamanhoPadrao ?? 'M', recolhido: false });
    }
  }

  return resultado;
}
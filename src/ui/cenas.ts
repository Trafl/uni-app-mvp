import type { Era } from '../features/aparencia/aparencia';
import type { Destino } from './destinos';

// Cenas de fundo por aba e por era (F16.7). Para pôr uma cena no app, basta o
// arquivo em src/ui/cenas/, com o nome <cena>-<era>-<peça>.webp: por exemplo
// itens-medieval-topo.webp e itens-medieval-canto.webp. Quem gera o arquivo é
// design/fundos/ajusta_cena.mjs; o pedido para a IA está no playbook, ao lado dele.

export type NomeCena =
  | 'itens'
  | 'armazem'
  | 'conhecimentos'
  | 'chat'
  | 'relacoes'
  | 'anotacoes'
  | 'personagens'
  | 'lore';

// Ficha, Fichas e Sistema não têm cena: só o céu (decisão do dono, 23/12/2026).
// A Biblioteca e as Facções também não, como nos modelos aprovados (F19.1 e F20.1).
// Lore e Guia dividem a mesma.
export const CENA_DO_DESTINO: Partial<Record<Destino, NomeCena>> = {
  itens: 'itens',
  armazem: 'armazem',
  conhecimentos: 'conhecimentos',
  chat: 'chat',
  relacoes: 'relacoes',
  anotacoes: 'anotacoes',
  personagens: 'personagens',
  lore: 'lore',
  guia: 'lore',
};

export type ArteCena = { era: Era; topo: string; canto: string | null };

/** Nome do arquivo, sem pasta nem extensão, e o endereço dele. */
export type ArquivosCena = Record<string, string>;

// Só os endereços entram no pacote; cada imagem baixa quando a aba dela abre.
const ARQUIVOS: ArquivosCena = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('./cenas/*.webp', { eager: true, query: '?url', import: 'default' }),
  ).map(([caminho, url]) => [caminho.replace(/^.*\/|\.webp$/g, ''), url]),
);

declare global {
  interface Window {
    /** Só no build do E2E: a arte de teste entra por aqui e nunca vai para o app. */
    __cenasDeTeste?: ArquivosCena;
  }
}

function arquivosDoApp(): ArquivosCena {
  if (import.meta.env.MODE === 'e2e' && window.__cenasDeTeste) return window.__cenasDeTeste;
  return ARQUIVOS;
}

/** A cena da aba na era pedida; sem ela, a da outra era; sem nenhuma, null (só o céu). */
export function escolherCena(
  destino: Destino,
  era: Era,
  arquivos: ArquivosCena = arquivosDoApp(),
): ArteCena | null {
  const nome = CENA_DO_DESTINO[destino];
  if (!nome) return null;
  const outra: Era = era === 'medieval' ? 'cosmico' : 'medieval';
  for (const candidata of [era, outra]) {
    const topo = arquivos[`${nome}-${candidata}-topo`];
    if (topo) return { era: candidata, topo, canto: arquivos[`${nome}-${candidata}-canto`] ?? null };
  }
  return null;
}

// Destinos da navegação por papel. Ficam fora do Shell para o App usá-los
// sem carregar o Shell (que vai sob demanda, depois do login).
export type DestinoJogador =
  | 'ficha'
  | 'itens'
  | 'conhecimentos'
  | 'chat'
  | 'relacoes'
  | 'anotacoes'
  | 'personagens'
  | 'faccoes'
  | 'biblioteca'
  | 'sistema';
export type DestinoMestre = 'fichas' | 'lore' | 'chat' | 'guia' | 'armazem' | 'faccoes' | 'biblioteca' | 'sistema';
export type Destino = DestinoJogador | DestinoMestre;

export const DESTINOS_JOGADOR: readonly DestinoJogador[] = ['ficha', 'itens', 'conhecimentos', 'chat'];
export const DESTINOS_MESTRE: readonly DestinoMestre[] = ['fichas', 'lore', 'chat', 'guia'];

// Personagens (PCs e NPCs liberados) fica no "Mais": a spec de produto 5.5
// exige a aba NPC para o jogador (decisão do dono, 19/12/2026).
export const MAIS_JOGADOR: readonly DestinoJogador[] = ['relacoes', 'anotacoes', 'personagens', 'faccoes', 'biblioteca', 'sistema'];
export const MAIS_MESTRE: readonly DestinoMestre[] = ['armazem', 'faccoes', 'biblioteca', 'sistema'];

export const TODOS_DESTINOS_JOGADOR: readonly DestinoJogador[] = [...DESTINOS_JOGADOR, ...MAIS_JOGADOR];
export const TODOS_DESTINOS_MESTRE: readonly DestinoMestre[] = [...DESTINOS_MESTRE, ...MAIS_MESTRE];

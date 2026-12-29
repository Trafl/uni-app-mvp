import type { LiberacaoLore, NoLore } from '../lore/lore';

// Cobertura das liberações de lore para UMA ficha (F7.2): 'so_no' libera só
// o nó; 'recursivo' libera o nó e todos os descendentes — o mesmo critério
// de no_liberado_para_mim, mas calculado por ficha (o RLS do jogador cobre
// qualquer PC dele, então a aba precisa refinar por personagem_id).
export function idsCobertosPorLiberacoes(
  liberacoes: readonly Pick<LiberacaoLore, 'no_id' | 'modo'>[],
  nos: readonly Pick<NoLore, 'id' | 'pai_id'>[],
): Set<string> {
  const filhosDe = new Map<string | null, Pick<NoLore, 'id' | 'pai_id'>[]>();
  for (const no of nos) {
    const lista = filhosDe.get(no.pai_id) ?? [];
    lista.push(no);
    filhosDe.set(no.pai_id, lista);
  }

  const cobertos = new Set<string>();
  for (const liberacao of liberacoes) {
    cobertos.add(liberacao.no_id);
    if (liberacao.modo !== 'recursivo') continue;
    const fila = [liberacao.no_id];
    while (fila.length > 0) {
      const atual = fila.pop()!;
      for (const filho of filhosDe.get(atual) ?? []) {
        if (!cobertos.has(filho.id)) {
          cobertos.add(filho.id);
          fila.push(filho.id);
        }
      }
    }
  }
  return cobertos;
}

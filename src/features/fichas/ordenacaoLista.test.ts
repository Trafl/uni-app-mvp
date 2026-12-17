import { describe, expect, it } from 'vitest';
import { moverItem } from './ordenacaoLista';

describe('reordenação de listas', () => {
  const itens = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  it('move o item arrastado para a posição de destino', () => {
    expect(moverItem(itens, 'c', 'a').map((item) => item.id)).toEqual(['c', 'a', 'b']);
  });

  it('mantém a lista quando um dos itens não existe', () => {
    expect(moverItem(itens, 'inexistente', 'a')).toBe(itens);
  });
});

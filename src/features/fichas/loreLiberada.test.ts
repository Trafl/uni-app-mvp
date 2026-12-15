import { describe, expect, it } from 'vitest';
import type { NoLore } from '../lore/lore';
import { idsCobertosPorLiberacoes } from './loreLiberada';

function no(id: string, pai_id: string | null = null, tipo: 'pasta' | 'documento' = 'documento'): NoLore {
  return { id, pai_id, tipo } as NoLore;
}

const MUNDO = 'mundo';
const REINO = 'reino';
const DOC = 'doc';
const DOC2 = 'doc2';
const SOLTO = 'solto';

const NOS = [no(MUNDO, null, 'pasta'), no(REINO, MUNDO, 'pasta'), no(DOC, REINO), no(DOC2, null), no(SOLTO, null)];

describe('idsCobertosPorLiberacoes', () => {
  it('so_no libera apenas o próprio nó', () => {
    const cobertos = idsCobertosPorLiberacoes([{ no_id: MUNDO, modo: 'so_no' }], NOS);
    expect([...cobertos]).toEqual([MUNDO]);
  });

  it('recursivo libera o nó e todos os descendentes', () => {
    const cobertos = idsCobertosPorLiberacoes([{ no_id: MUNDO, modo: 'recursivo' }], NOS);
    expect(cobertos).toEqual(new Set([MUNDO, REINO, DOC]));
  });

  it('recursivo cobre netos em qualquer profundidade', () => {
    const cobertos = idsCobertosPorLiberacoes([{ no_id: REINO, modo: 'recursivo' }], NOS);
    expect(cobertos).toEqual(new Set([REINO, DOC]));
  });

  it('mistura de liberações une os conjuntos', () => {
    const cobertos = idsCobertosPorLiberacoes(
      [
        { no_id: MUNDO, modo: 'recursivo' },
        { no_id: SOLTO, modo: 'so_no' },
      ],
      NOS,
    );
    expect(cobertos).toEqual(new Set([MUNDO, REINO, DOC, SOLTO]));
  });

  it('liberação de nó fora da lista só cobre ele mesmo', () => {
    const cobertos = idsCobertosPorLiberacoes([{ no_id: 'fantasma', modo: 'recursivo' }], NOS);
    expect(cobertos).toEqual(new Set(['fantasma']));
  });
});

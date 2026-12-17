import { describe, expect, it } from 'vitest';
import { CODIGOS_ATRIBUTO, completarAtributos } from './atributos';

describe('completarAtributos', () => {
  it('devolve sempre os oito atributos na ordem da spec', () => {
    const resultado = completarAtributos([]);
    expect(resultado).toHaveLength(8);
    expect(resultado.map((a) => a.codigo)).toEqual([...CODIGOS_ATRIBUTO]);
    expect(resultado.every((a) => a.valor === 0 && a.dado === '' && !a.principal)).toBe(true);
  });

  it('preenche valores existentes e mantém os ausentes zerados', () => {
    const resultado = completarAtributos([
      { codigo: 'FOR', valor: 3, dado: 'D20', principal: true },
      { codigo: 'AGI', valor: -1, dado: null, principal: null },
    ]);
    const forca = resultado.find((a) => a.codigo === 'FOR');
    const agilidade = resultado.find((a) => a.codigo === 'AGI');
    expect(forca).toMatchObject({ valor: 3, dado: 'D20', principal: true });
    expect(agilidade).toMatchObject({ valor: -1, dado: '', principal: false });
  });
});

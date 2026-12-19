import { describe, expect, it } from 'vitest';
import { layoutInicial, reducerLayout } from '../layoutFicha';
import { abasAlteradas, aplicarCarregado } from './useLayoutFicha';

const ids = (lista: { id: string }[]) => lista.map((p) => p.id);
const novo = () => {
  const layout = layoutInicial();
  return { dono: 'a|b', layout, persistido: layout };
};

describe('aplicarCarregado', () => {
  it('aplica o layout carregado e o marca como gravado', () => {
    const estado = aplicarCarregado(novo(), {
      resumo: [{ id: 'energia', ordem: 0, tamanho: 'L', recolhido: true }],
    });
    expect(ids(estado.layout.resumo)).toEqual(['energia', 'recursos', 'atributos', 'passivos', 'bonus']);
    expect(estado.layout.resumo[0]).toMatchObject({ tamanho: 'L', recolhido: true });
    expect(abasAlteradas(estado)).toEqual([]);
  });

  it('null volta a aba ao padrão', () => {
    let estado = aplicarCarregado(novo(), { resumo: [{ id: 'energia', ordem: 0, tamanho: 'L', recolhido: false }] });
    estado = aplicarCarregado(estado, { resumo: null });
    expect(ids(estado.layout.resumo)).toEqual(['recursos', 'atributos', 'passivos', 'bonus', 'energia']);
  });

  it('mantém mudança local ainda não gravada, que passa a ser gravada', () => {
    let estado = novo();
    estado = {
      ...estado,
      layout: reducerLayout(estado.layout, { tipo: 'mover', subAba: 'resumo', ativo: 'bonus', sobre: 'recursos' }),
    };
    estado = aplicarCarregado(estado, { resumo: null, itens: [] });
    expect(ids(estado.layout.resumo)[0]).toBe('bonus');
    expect(abasAlteradas(estado)).toEqual(['resumo']);
  });
});

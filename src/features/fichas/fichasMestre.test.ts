import { describe, expect, it } from 'vitest';
import { dividirFichasPorAtivo, type FichaPcResumo } from './fichasMestre';

const fichas: FichaPcResumo[] = [
  { id: '1', nome: 'Ativo Um', ativo: true, donoEmail: 'a@x.com' },
  { id: '2', nome: 'Arquivado', ativo: false, donoEmail: 'b@x.com' },
  { id: '3', nome: 'Ativo Dois', ativo: true, donoEmail: 'c@x.com' },
];

describe('dividirFichasPorAtivo', () => {
  it('separa fichas ativas das arquivadas', () => {
    const { ativas, arquivadas } = dividirFichasPorAtivo(fichas);
    expect(ativas.map((f) => f.id)).toEqual(['1', '3']);
    expect(arquivadas.map((f) => f.id)).toEqual(['2']);
  });

  it('retorna listas vazias quando não há fichas', () => {
    const { ativas, arquivadas } = dividirFichasPorAtivo([]);
    expect(ativas).toEqual([]);
    expect(arquivadas).toEqual([]);
  });
});

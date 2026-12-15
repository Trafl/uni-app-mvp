import { describe, expect, it } from 'vitest';
import {
  caminhoDoNo,
  montarArvoreLore,
  nosDaSubarvoreLore,
  pastasDestino,
  textoDataNo,
} from './lore';
import type { NoLore } from './lore';

function no(parcial: Partial<NoLore> & { id: string; titulo: string }): NoLore {
  return {
    pai_id: null,
    tipo: 'pasta',
    ordem: 0,
    midia_id: null,
    ano_mundo: null,
    texto_data: null,
    posicao_ano: null,
    conteudo_md: '',
    criado_em: '2026-01-01T00:00:00Z',
    ...parcial,
  } as NoLore;
}

describe('montarArvoreLore', () => {
  it('monta a hierarquia e ignora pai inexistente', () => {
    const nos = [
      no({ id: 'a', titulo: 'Mundo' }),
      no({ id: 'b', titulo: 'Doc', tipo: 'documento', pai_id: 'a' }),
      no({ id: 'c', titulo: 'Órfão', pai_id: 'zzz' }),
    ];
    const arvore = montarArvoreLore(nos);
    expect(arvore.map((n) => n.id)).toEqual(['a', 'c']);
    expect(arvore[0].filhos.map((n) => n.id)).toEqual(['b']);
  });
});

describe('nosDaSubarvoreLore', () => {
  it('inclui o próprio nó e todos os descendentes', () => {
    const nos = [
      no({ id: 'a', titulo: 'A' }),
      no({ id: 'b', titulo: 'B', pai_id: 'a' }),
      no({ id: 'c', titulo: 'C', pai_id: 'b' }),
      no({ id: 'd', titulo: 'D' }),
    ];
    const ids = nosDaSubarvoreLore(nos[0], nos);
    expect([...ids].sort()).toEqual(['a', 'b', 'c']);
  });
});

describe('caminhoDoNo', () => {
  it('monta o caminho até a raiz', () => {
    const nos = [
      no({ id: 'a', titulo: 'Planeta' }),
      no({ id: 'b', titulo: 'Reino', pai_id: 'a' }),
      no({ id: 'c', titulo: 'Cidade', pai_id: 'b' }),
    ];
    expect(caminhoDoNo(nos[2], nos)).toBe('Planeta > Reino > Cidade');
  });
});

describe('textoDataNo', () => {
  it('combina ano do mundo e texto da data', () => {
    expect(textoDataNo({ ano_mundo: -120, texto_data: 'Inverno eterno' })).toBe(
      'Ano -120 — Inverno eterno',
    );
    expect(textoDataNo({ ano_mundo: null, texto_data: null })).toBe('');
    expect(textoDataNo({ ano_mundo: 5, texto_data: null })).toBe('Ano 5');
  });
});

describe('pastasDestino', () => {
  it('lista só pastas, excluindo os ids informados', () => {
    const nos = [
      no({ id: 'a', titulo: 'A' }),
      no({ id: 'b', titulo: 'B', pai_id: 'a' }),
      no({ id: 'd', titulo: 'Doc', tipo: 'documento', pai_id: 'a' }),
    ];
    expect(pastasDestino(nos).map((p) => p.id)).toEqual(['a', 'b']);
    expect(pastasDestino(nos, new Set(['a', 'b'])).map((p) => p.id)).toEqual([]);
  });
});

describe('linha do tempo (F6.7/F6.8)', () => {
  const doc = (id: string, titulo: string, ano: number | null, pos: number | null) =>
    no({ id, titulo, tipo: 'documento', pai_id: 'p', ano_mundo: ano, posicao_ano: pos });

  it('separa eventos com data dos sem data e ordena por ano e posição', async () => {
    const { eventosDaLinhaDoTempo, eventosSemData } = await import('./lore');
    const nos = [
      doc('a', 'Depois', 100, 2),
      doc('b', 'Antes', 100, 1),
      doc('c', 'Ano neg', -50, 1),
      doc('d', 'Sem data', null, null),
      no({ id: 'p', titulo: 'Pasta', tipo: 'pasta' }),
    ];
    expect(eventosDaLinhaDoTempo(nos).map((n) => n.id)).toEqual(['c', 'b', 'a']);
    expect(eventosSemData(nos).map((n) => n.id)).toEqual(['d']);
  });

  it('calcularPosicionamento: antes/depois calculam o ponto médio', async () => {
    const { calcularPosicionamento } = await import('./lore');
    const eventos = [doc('a', 'A', 100, 1), doc('b', 'B', 100, 3), doc('c', 'C', 100, 5)];
    // C depois de A => entre 1 e 3? não: depois de A => 2 (entre A e B).
    expect(calcularPosicionamento('c', 'a', 'depois', eventos)).toEqual([
      { id: 'c', posicao_ano: 2 },
    ]);
    // A antes de C => entre B(3) e C(5) => 4? A sai da lista: restantes B,C; antes de C => entre B e C = 4.
    expect(calcularPosicionamento('a', 'c', 'antes', eventos)).toEqual([
      { id: 'a', posicao_ano: 4 },
    ]);
    // Início do ano: referência nula + antes.
    expect(calcularPosicionamento('c', null, 'antes', eventos)).toEqual([
      { id: 'c', posicao_ano: 0.5 },
    ]);
    // Fim do ano: referência nula + depois.
    expect(calcularPosicionamento('a', null, 'depois', eventos)).toEqual([
      { id: 'a', posicao_ano: 6 },
    ]);
  });

  it('posições apertadas redistribuem o ano inteiro', async () => {
    const { calcularPosicionamento } = await import('./lore');
    const eventos = [
      doc('a', 'A', 100, 1),
      doc('b', 'B', 100, 1.0000001),
      doc('c', 'C', 100, 3),
    ];
    // C antes de B: folga minúscula => redistribui 1..3 na nova ordem A,C,B.
    const atualizacoes = calcularPosicionamento('c', 'b', 'antes', eventos);
    expect(atualizacoes).toEqual([
      { id: 'a', posicao_ano: 1 },
      { id: 'c', posicao_ano: 2 },
      { id: 'b', posicao_ano: 3 },
    ]);
  });
});

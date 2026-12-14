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

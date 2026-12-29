import { describe, expect, it, vi } from 'vitest';
import { limiteDoHistorico } from './historico';
import { buscarIdentidadeChat, identidadeDoJogador } from './identidade';

vi.mock('../../shared/supabase', () => ({ supabase: {} }));

const pc = (id: string, ativo: boolean) => ({ id, nome: `PC ${id}`, ativo });

describe('identidade no chat', () => {
  it('o mestre fala como "Mestre", sem consultar personagens', async () => {
    const { eu, meus } = await buscarIdentidadeChat('mestre@exemplo.com', 'mestre');
    expect(eu).toEqual({ autor: 'mestre', nome: 'Mestre', morto: false });
    expect([...meus]).toEqual(['mestre']);
  });

  it('o jogador fala com o PC vivo, mesmo com um morto mais novo', () => {
    const { eu, meus } = identidadeDoJogador([pc('novo', false), pc('vivo', true)]);
    expect(eu).toEqual({ autor: 'vivo', nome: 'PC vivo', morto: false });
    expect([...meus]).toEqual(['novo', 'vivo']);
  });

  it('sem PC vivo, fala com o último, marcado como morto', () => {
    expect(identidadeDoJogador([pc('ultimo', false), pc('antigo', false)]).eu).toEqual({
      autor: 'ultimo',
      nome: 'PC ultimo',
      morto: true,
    });
  });

  it('sem nenhum personagem, não há quem fale', () => {
    expect(identidadeDoJogador([]).eu).toBeNull();
  });
});

describe('limiteDoHistorico', () => {
  it('fica 48 horas antes de agora', () => {
    expect(limiteDoHistorico(Date.parse('2026-12-24T20:30:00.000Z'))).toBe('2026-12-22T20:30:00.000Z');
  });
});

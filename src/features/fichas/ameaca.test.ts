import { beforeEach, describe, expect, it, vi } from 'vitest';
import { criarSupabaseFalso, type SupabaseFalso } from '../../shared/testes/supabaseFalso';

const estado = vi.hoisted(() => ({ falso: null as unknown as SupabaseFalso }));

vi.mock('../../shared/supabase', () => ({
  supabase: {
    from: (tabela: string) => estado.falso.cliente.from(tabela),
    rpc: (nome: string, args?: unknown) => estado.falso.cliente.rpc(nome, args),
  },
}));

import { buscarNivelAmeaca, buscarPoderTotal, listarPcsReferencia } from './ameaca';

beforeEach(() => {
  estado.falso = criarSupabaseFalso();
});

describe('poder total', () => {
  it('pede o poder total ao banco pelo personagem', async () => {
    estado.falso.responderRpc('poder_total', { data: 2924 });
    await expect(buscarPoderTotal('pc-1')).resolves.toBe(2924);
    expect(estado.falso.rpcs).toEqual([{ nome: 'poder_total', args: { p_personagem: 'pc-1' } }]);
  });

  it('sem permissão de ver, o banco devolve nulo e o app repassa nulo', async () => {
    estado.falso.responderRpc('poder_total', { data: null });
    await expect(buscarPoderTotal('npc-oculto')).resolves.toBeNull();
  });

  it('erro do banco chega a quem chamou', async () => {
    estado.falso.responderRpc('poder_total', { error: new Error('falhou') });
    await expect(buscarPoderTotal('pc-1')).rejects.toThrow('falhou');
  });
});

describe('nível de ameaça', () => {
  it('jogador não manda referência: o banco usa o PC ativo dele', async () => {
    estado.falso.responderRpc('nivel_ameaca', { data: 4 });
    await expect(buscarNivelAmeaca('npc-1')).resolves.toBe(4);
    expect(estado.falso.rpcs[0]).toEqual({ nome: 'nivel_ameaca', args: { p_alvo: 'npc-1', p_referencia: undefined } });
  });

  it('mestre informa o PC de referência; nulo vira "sem referência"', async () => {
    await buscarNivelAmeaca('npc-1', 'pc-2');
    await buscarNivelAmeaca('npc-1', null);
    expect(estado.falso.rpcs.map((r) => r.args)).toEqual([
      { p_alvo: 'npc-1', p_referencia: 'pc-2' },
      { p_alvo: 'npc-1', p_referencia: undefined },
    ]);
  });

  it('PCs de referência: qualquer PC, ativo ou não, por nome', async () => {
    estado.falso.responder('personagens', {
      data: [{ id: 'pc-1', nome: 'Ana', ativo: false, extra: 'ignorado' }],
    });
    await expect(listarPcsReferencia()).resolves.toEqual([{ id: 'pc-1', nome: 'Ana', ativo: false }]);
    expect(estado.falso.passos(estado.falso.consultas[0])).toEqual([
      ['select', 'id, nome, ativo'],
      ['eq', 'tipo', 'PC'],
      ['order', 'nome'],
    ]);
  });
});
